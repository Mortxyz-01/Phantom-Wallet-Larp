import UIKit
import WebKit

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {

    private var webView: WKWebView!
    private var bridge: PhantomBridge!
    private var privacyVeil: UIView!
    private var lastSafeTopPx: Int = 0
    private var lastSafeBottomPx: Int = 0

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return .lightContent
    }

    override var prefersStatusBarHidden: Bool {
        return false
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(LocalAssetSchemeHandler(), forURLScheme: LocalAssetSchemeHandler.scheme)

        let contentController = WKUserContentController()
        contentController.addUserScript(PhantomBridge.userScript)
        config.userContentController = contentController

        let wv = WKWebView(frame: view.bounds, configuration: config)
        wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        wv.backgroundColor = .black
        wv.isOpaque = false
        wv.scrollView.backgroundColor = .black
        wv.scrollView.bounces = false
        wv.scrollView.showsVerticalScrollIndicator = false
        wv.scrollView.showsHorizontalScrollIndicator = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.navigationDelegate = self
        wv.uiDelegate = self
        self.webView = wv

        let nativeBridge = PhantomBridge(webView: wv, viewController: self)
        self.bridge = nativeBridge
        contentController.add(nativeBridge, name: PhantomBridge.messageHandlerName)

        view.addSubview(wv)

        // Left-edge swipe gesture triggers web app's back stack handler
        let edgeSwipe = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(handleEdgeSwipe(_:)))
        edgeSwipe.edges = .left
        view.addGestureRecognizer(edgeSwipe)

        // Privacy veil hides balances in the iOS App Switcher
        let veil = UIView(frame: view.bounds)
        veil.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        veil.backgroundColor = .black
        veil.isHidden = true
        view.addSubview(veil)
        self.privacyVeil = veil

        if let entryURL = URL(string: "\(LocalAssetSchemeHandler.scheme)://\(LocalAssetSchemeHandler.host)/index.html") {
            wv.load(URLRequest(url: entryURL))
        }
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        let top = Int(round(view.safeAreaInsets.top))
        let bottom = Int(round(view.safeAreaInsets.bottom))
        lastSafeTopPx = top
        lastSafeBottomPx = bottom
        applySafeAreaCSS()
    }

    func setPrivacyVeilVisible(_ visible: Bool) {
        DispatchQueue.main.async { [weak self] in
            self?.privacyVeil?.isHidden = !visible
        }
    }

    func notifyAppResumed(awayMs: Int) {
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(
                "if(typeof window.__phantomAppResumed==='function'){window.__phantomAppResumed(\(awayMs));}",
                completionHandler: nil
            )
        }
    }

    private func applySafeAreaCSS() {
        let js = """
        document.documentElement.style.setProperty('--safe-top','\(lastSafeTopPx)px');
        document.documentElement.style.setProperty('--safe-bottom','\(lastSafeBottomPx)px');
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    @objc private func handleEdgeSwipe(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .recognized else { return }
        webView?.evaluateJavaScript(
            "(typeof window.__phantomHandleBack === 'function' ? window.__phantomHandleBack() : false)",
            completionHandler: nil
        )
    }

    // MARK: - WKNavigationDelegate

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        applySafeAreaCSS()
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        if url.scheme == LocalAssetSchemeHandler.scheme {
            decisionHandler(.allow)
            return
        }
        if navigationAction.navigationType == .linkActivated || navigationAction.targetFrame == nil {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    // MARK: - WKUIDelegate (Camera permission for QR scanner in iOS 15+)

    func webView(
        _ webView: WKWebView,
        requestMediaCapturePermissionFor origin: WKSecurityOrigin,
        initiatedByFrame frame: WKFrameInfo,
        type: WKMediaCaptureType,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        if origin.protocol == LocalAssetSchemeHandler.scheme {
            decisionHandler(.grant)
        } else {
            decisionHandler(.prompt)
        }
    }
}
