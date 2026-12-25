import AudioToolbox
import Foundation
import LocalAuthentication
import Photos
import UIKit
import UserNotifications
import WebKit

/// Native iOS bridge matching Android's `window.PhantomNative` contract.
final class PhantomBridge: NSObject, WKScriptMessageHandler {

    static let messageHandlerName = "phantomBridge"

    private weak var webView: WKWebView?
    private weak var viewController: UIViewController?

    private var sequenceTimer: DispatchSourceTimer?
    private var sequenceActive = false
    private var sequenceGeneration = 0
    private var sequenceSent = 0
    private var sequenceTotal = 0
    private var scheduledSequenceIds: [String] = []

    init(webView: WKWebView, viewController: UIViewController) {
        self.webView = webView
        self.viewController = viewController
        super.init()
    }

    /// Injected at document start so `app.js` detects `window.PhantomNative` immediately.
    static var userScript: WKUserScript {
        let js = """
        (function() {
          if (window.PhantomNative) return;
          var pending = {};
          var seq = 0;

          window.__phantomResolveBridge = function(id, value) {
            var entry = pending[id];
            if (!entry) return;
            delete pending[id];
            entry.resolve(value);
          };

          function post(action, payload) {
            if (!window.webkit || !window.webkit.messageHandlers || !window.webkit.messageHandlers.phantomBridge) {
              return;
            }
            window.webkit.messageHandlers.phantomBridge.postMessage({
              action: action,
              payload: payload || {}
            });
          }

          function postAsync(action, payload) {
            return new Promise(function(resolve) {
              var id = ++seq;
              pending[id] = { resolve: resolve };
              var body = payload || {};
              body.__callbackId = id;
              post(action, body);
            });
          }

          window.PhantomNative = {
            platform: 'ios',
            vibrate: function(ms) {
              post('vibrate', { ms: Number(ms) || 40 });
            },
            hapticTick: function(type) {
              post('hapticTick', { type: String(type || 'tick') });
            },
            copyText: function(text) {
              post('copyText', { text: String(text == null ? '' : text) });
            },
            readClipboard: function() {
              return postAsync('readClipboard', {});
            },
            shareText: function(title, text) {
              post('shareText', { title: String(title || ''), text: String(text || '') });
            },
            shareImageBase64: function(base64Png, caption) {
              post('shareImageBase64', { base64Png: String(base64Png || ''), caption: String(caption || '') });
            },
            saveImageToGallery: function(base64Png, filename) {
              return postAsync('saveImageToGallery', {
                base64Png: String(base64Png || ''),
                filename: String(filename || '')
              });
            },
            showSystemNotification: function(title, body, delayMs) {
              post('showSystemNotification', {
                title: String(title || ''),
                body: String(body || ''),
                delayMs: Number(delayMs) || 0
              });
              return true;
            },
            startNotificationSequence: function(title, body, intervalMs, count, initialDelayMs) {
              if (!title || !String(title).trim() || !body || !String(body).trim()) return false;
              var iMs = Number(intervalMs);
              var c = Number(count);
              var dMs = Number(initialDelayMs);
              if (!(iMs >= 1000 && iMs <= 3600000 && c >= 1 && c <= 100 && dMs >= 0 && dMs <= 60000)) {
                return false;
              }
              post('startNotificationSequence', {
                title: String(title),
                body: String(body),
                intervalMs: iMs,
                count: c,
                initialDelayMs: dMs
              });
              return true;
            },
            stopNotificationSequence: function() {
              post('stopNotificationSequence', {});
            },
            authenticateBiometric: function() {
              post('authenticateBiometric', {});
            }
          };
        })();
        """
        return WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == Self.messageHandlerName,
              let body = message.body as? [String: Any],
              let action = body["action"] as? String else {
            return
        }
        let payload = (body["payload"] as? [String: Any]) ?? [:]

        switch action {
        case "vibrate":
            let ms = (payload["ms"] as? NSNumber)?.intValue ?? 40
            handleVibrate(ms: ms)

        case "hapticTick":
            let type = (payload["type"] as? String) ?? "tick"
            handleHaptic(type: type)

        case "copyText":
            let text = (payload["text"] as? String) ?? ""
            UIPasteboard.general.string = text

        case "readClipboard":
            let callbackId = (payload["__callbackId"] as? NSNumber)?.intValue ?? 0
            let clip = UIPasteboard.general.string ?? ""
            resolveBridge(callbackId: callbackId, jsValueLiteral: Self.jsStringLiteral(clip))

        case "shareText":
            let title = (payload["title"] as? String) ?? "Phantom"
            let text = (payload["text"] as? String) ?? ""
            presentShareSheet(items: [text], subject: title)

        case "shareImageBase64":
            let b64 = (payload["base64Png"] as? String) ?? ""
            let caption = (payload["caption"] as? String) ?? ""
            if let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
               let image = UIImage(data: data) {
                var items: [Any] = [image]
                if !caption.isEmpty { items.append(caption) }
                presentShareSheet(items: items, subject: "Share Phantom Card")
            }

        case "saveImageToGallery":
            let callbackId = (payload["__callbackId"] as? NSNumber)?.intValue ?? 0
            let b64 = (payload["base64Png"] as? String) ?? ""
            saveImageToPhotos(base64Png: b64) { [weak self] ok in
                self?.resolveBridge(callbackId: callbackId, jsValueLiteral: ok ? "true" : "false")
            }

        case "showSystemNotification":
            let title = (payload["title"] as? String) ?? "Phantom"
            let text = (payload["body"] as? String) ?? ""
            let delayMs = min(60000, max(0, (payload["delayMs"] as? NSNumber)?.intValue ?? 0))
            scheduleSingleNotification(title: title, body: text, delayMs: delayMs)

        case "startNotificationSequence":
            let title = (payload["title"] as? String) ?? ""
            let text = (payload["body"] as? String) ?? ""
            let intervalMs = (payload["intervalMs"] as? NSNumber)?.intValue ?? 5000
            let count = (payload["count"] as? NSNumber)?.intValue ?? 1
            let initialDelayMs = (payload["initialDelayMs"] as? NSNumber)?.intValue ?? 0
            startNotificationSequence(
                title: title,
                body: text,
                intervalMs: intervalMs,
                count: count,
                initialDelayMs: initialDelayMs
            )

        case "stopNotificationSequence":
            stopNotificationSequence()

        case "authenticateBiometric":
            authenticateBiometric()

        default:
            break
        }
    }

    // MARK: - Haptics

    private func handleVibrate(ms: Int) {
        if ms >= 30 {
            let gen = UIImpactFeedbackGenerator(style: .heavy)
            gen.prepare()
            gen.impactOccurred()
        } else if ms >= 14 {
            let gen = UIImpactFeedbackGenerator(style: .medium)
            gen.prepare()
            gen.impactOccurred()
        } else {
            let gen = UISelectionFeedbackGenerator()
            gen.prepare()
            gen.selectionChanged()
        }
    }

    private func handleHaptic(type: String) {
        switch type {
        case "heavy":
            let gen = UIImpactFeedbackGenerator(style: .heavy)
            gen.prepare()
            gen.impactOccurred()
        case "click":
            let gen = UIImpactFeedbackGenerator(style: .medium)
            gen.prepare()
            gen.impactOccurred()
        default:
            let gen = UISelectionFeedbackGenerator()
            gen.prepare()
            gen.selectionChanged()
        }
    }

    // MARK: - Share & Photos

    private func presentShareSheet(items: [Any], subject: String) {
        DispatchQueue.main.async { [weak self] in
            guard let vc = self?.viewController else { return }
            let activity = UIActivityViewController(activityItems: items, applicationActivities: nil)
            activity.setValue(subject, forKey: "subject")
            if let popover = activity.popoverPresentationController {
                popover.sourceView = vc.view
                popover.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 0, height: 0)
                popover.permittedArrowDirections = []
            }
            vc.present(activity, animated: true)
        }
    }

    private func saveImageToPhotos(base64Png: String, completion: @escaping (Bool) -> Void) {
        guard let data = Data(base64Encoded: base64Png, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data) else {
            completion(false)
            return
        }

        let saveBlock = {
            PHPhotoLibrary.shared().performChanges({
                PHAssetChangeRequest.creationRequestForAsset(from: image)
            }) { success, _ in
                DispatchQueue.main.async {
                    completion(success)
                }
            }
        }

        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            if status == .authorized || status == .limited {
                saveBlock()
            } else {
                DispatchQueue.main.async {
                    completion(false)
                }
            }
        }
    }

    // MARK: - Notifications

    private func ensureNotificationPermission(completion: @escaping (Bool) -> Void) {
        let center = UNUserNotificationCenter.current()
        center.getNotificationSettings { settings in
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                DispatchQueue.main.async { completion(true) }
            case .notDetermined:
                center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                    DispatchQueue.main.async { completion(granted) }
                }
            default:
                DispatchQueue.main.async { completion(false) }
            }
        }
    }

    private func scheduleSingleNotification(title: String, body: String, delayMs: Int) {
        ensureNotificationPermission { [weak self] granted in
            guard let self = self else { return }
            self.evaluateJS("if(typeof window.__phantomNotificationPermissionResult==='function'){window.__phantomNotificationPermissionResult(\(granted ? "true" : "false"));}")
            guard granted else { return }

            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default

            let seconds = max(0.2, Double(delayMs) / 1000.0)
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
            let request = UNNotificationRequest(
                identifier: "phantom_single_\(UUID().uuidString)",
                content: content,
                trigger: trigger
            )
            UNUserNotificationCenter.current().add(request, withCompletionHandler: nil)
        }
    }

    private func startNotificationSequence(title: String, body: String, intervalMs: Int, count: Int, initialDelayMs: Int) {
        guard !sequenceActive else { return }
        sequenceActive = true
        sequenceSent = 0
        sequenceTotal = count
        sequenceGeneration += 1
        let generation = sequenceGeneration

        notifySequenceStatus(status: "permission", sent: 0, total: count)

        ensureNotificationPermission { [weak self] granted in
            guard let self = self, generation == self.sequenceGeneration, self.sequenceActive else { return }
            if !granted {
                self.sequenceActive = false
                self.notifySequenceStatus(status: "denied", sent: 0, total: count)
                return
            }

            // Pre-schedule local notifications (up to iOS's 64 pending limit) so they fire even if minimized.
            let center = UNUserNotificationCenter.current()
            var ids: [String] = []
            let maxScheduled = min(count, 60)
            for idx in 0..<maxScheduled {
                let fireDelaySec = max(0.2, (Double(initialDelayMs) + Double(idx) * Double(intervalMs)) / 1000.0)
                let content = UNMutableNotificationContent()
                content.title = title
                content.body = body
                content.sound = .default

                let id = "phantom_seq_\(generation)_\(idx)"
                ids.append(id)
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: fireDelaySec, repeats: false)
                let req = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
                center.add(req, withCompletionHandler: nil)
            }
            self.scheduledSequenceIds = ids

            self.notifySequenceStatus(status: "running", sent: 0, total: count)

            let timer = DispatchSource.makeTimerSource(queue: .main)
            timer.schedule(
                deadline: .now() + .milliseconds(max(100, initialDelayMs)),
                repeating: .milliseconds(intervalMs)
            )
            timer.setEventHandler { [weak self] in
                guard let self = self, generation == self.sequenceGeneration, self.sequenceActive else {
                    timer.cancel()
                    return
                }
                self.sequenceSent += 1
                if self.sequenceSent >= self.sequenceTotal {
                    timer.cancel()
                    self.sequenceTimer = nil
                    self.sequenceActive = false
                    self.scheduledSequenceIds.removeAll()
                    self.notifySequenceStatus(status: "completed", sent: self.sequenceSent, total: self.sequenceTotal)
                } else {
                    self.notifySequenceStatus(status: "running", sent: self.sequenceSent, total: self.sequenceTotal)
                }
            }
            self.sequenceTimer = timer
            timer.resume()
        }
    }

    private func stopNotificationSequence() {
        sequenceTimer?.cancel()
        sequenceTimer = nil
        if !scheduledSequenceIds.isEmpty {
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: scheduledSequenceIds)
            scheduledSequenceIds.removeAll()
        }
        guard sequenceActive else { return }
        sequenceGeneration += 1
        let sent = sequenceSent
        let total = sequenceTotal
        sequenceActive = false
        notifySequenceStatus(status: "stopped", sent: sent, total: total)
    }

    private func notifySequenceStatus(status: String, sent: Int, total: Int) {
        evaluateJS("if(typeof window.__phantomNotificationSequenceStatus==='function'){window.__phantomNotificationSequenceStatus('\(status)',\(sent),\(total));}")
    }

    // MARK: - Biometrics (Face ID / Touch ID / Passcode)

    private func authenticateBiometric() {
        let context = LAContext()
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else {
            notifyBiometricResult(false)
            return
        }
        context.evaluatePolicy(
            .deviceOwnerAuthentication,
            localizedReason: "Verify your identity to access your wallet"
        ) { [weak self] success, _ in
            DispatchQueue.main.async {
                self?.notifyBiometricResult(success)
            }
        }
    }

    private func notifyBiometricResult(_ ok: Bool) {
        evaluateJS("if(typeof window.__phantomBiometricResult==='function'){window.__phantomBiometricResult(\(ok ? "true" : "false"));}")
    }

    // MARK: - JS Helpers

    private func resolveBridge(callbackId: Int, jsValueLiteral: String) {
        evaluateJS("if(typeof window.__phantomResolveBridge==='function'){window.__phantomResolveBridge(\(callbackId),\(jsValueLiteral));}")
    }

    private func evaluateJS(_ script: String) {
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(script, completionHandler: nil)
        }
    }

    private static func jsStringLiteral(_ value: String) -> String {
        guard let data = try? JSONEncoder().encode(value),
              let encoded = String(data: data, encoding: .utf8) else {
            return "\"\""
        }
        return encoded
    }
}
