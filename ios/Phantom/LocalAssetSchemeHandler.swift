import Foundation
import WebKit

/// Serves bundled web assets from `www/` over `phantom://app/...`
/// (iOS equivalent of Android's WebViewAssetLoader).
final class LocalAssetSchemeHandler: NSObject, WKURLSchemeHandler {

    static let scheme = "phantom"
    static let host = "app"

    private let wwwRootURL: URL?

    override init() {
        self.wwwRootURL = Bundle.main.resourceURL?.appendingPathComponent("www", isDirectory: true)
        super.init()
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let requestURL = urlSchemeTask.request.url,
              let root = wwwRootURL else {
            finishNotFound(urlSchemeTask, url: urlSchemeTask.request.url)
            return
        }

        var relativePath = requestURL.path
        if relativePath.hasPrefix("/") {
            relativePath.removeFirst()
        }
        if relativePath.isEmpty {
            relativePath = "index.html"
        }

        let candidateURL = root.appendingPathComponent(relativePath).standardizedFileURL
        let standardizedRoot = root.standardizedFileURL.path

        // Prevent path traversal outside www/
        guard candidateURL.path.hasPrefix(standardizedRoot),
              FileManager.default.fileExists(atPath: candidateURL.path),
              let data = try? Data(contentsOf: candidateURL) else {
            finishNotFound(urlSchemeTask, url: requestURL)
            return
        }

        let mimeType = Self.mimeType(for: candidateURL.pathExtension.lowercased())
        let headers: [String: String] = [
            "Content-Type": mimeType,
            "Content-Length": "\(data.count)",
            "Cache-Control": "no-cache"
        ]

        if let response = HTTPURLResponse(
            url: requestURL,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) {
            urlSchemeTask.didReceive(response)
            urlSchemeTask.didReceive(data)
            urlSchemeTask.didFinish()
        } else {
            finishNotFound(urlSchemeTask, url: requestURL)
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Synchronous local file reads complete immediately.
    }

    private func finishNotFound(_ task: WKURLSchemeTask, url: URL?) {
        let fallbackURL = url ?? URL(string: "\(Self.scheme)://\(Self.host)/")!
        let response = HTTPURLResponse(
            url: fallbackURL,
            statusCode: 404,
            httpVersion: "HTTP/1.1",
            headerFields: ["Content-Type": "text/plain"]
        )!
        task.didReceive(response)
        task.didReceive(Data("Not Found".utf8))
        task.didFinish()
    }

    private static func mimeType(for ext: String) -> String {
        switch ext {
        case "html", "htm": return "text/html; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "js", "mjs": return "application/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "gif": return "image/gif"
        case "ico": return "image/x-icon"
        case "woff2": return "font/woff2"
        case "woff": return "font/woff"
        case "ttf": return "font/ttf"
        case "b64", "txt": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }
}
