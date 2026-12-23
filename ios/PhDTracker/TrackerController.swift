import UIKit
import WebKit

final class TrackerController: UIViewController, WKNavigationDelegate {
    private let alerts = TrackerNotifications()
    private let index = Bundle.main.url(forResource: "index", withExtension: "html")
    private var webView: WKWebView!
    private var loaded = false
    private var requestedPage: String?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 1, green: 254/255, blue: 251/255, alpha: 1)
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.userContentController.add(Bridge(self), name: "phd")
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: safe.topAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor)
        ])
        alerts.onError = { [weak self] text in self?.send("error", text) }
        loadTracker()
    }

    private func loadTracker() {
        guard let index else {
            let message = UILabel()
            message.text = "PhD Tracker is missing its app files. Please reinstall it."
            message.numberOfLines = 0
            message.textAlignment = .center
            message.frame = view.bounds.insetBy(dx: 24, dy: 24)
            view.addSubview(message)
            return
        }
        loaded = false
        webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
    }

    private func isTracker(_ url: URL?) -> Bool {
        guard let url, let index, url.isFileURL else { return false }
        return url.standardizedFileURL.path == index.standardizedFileURL.path
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let localPage = action.targetFrame?.isMainFrame == true && isTracker(action.request.url)
        decisionHandler(localPage ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        if let requestedPage { open(requestedPage) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loadTracker()
    }

    func open(_ page: String) {
        guard ["overview", "reading", "writing", "exercise"].contains(page) else { return }
        guard loaded else { requestedPage = page; return }
        requestedPage = nil
        send("open", page)
    }

    private func send(_ method: String, _ value: String) {
        webView.callAsyncJavaScript("window.PhDMobile?.[method]?.(value)",
                                    arguments: ["method": method, "value": value],
                                    in: nil, in: .page, completionHandler: nil)
    }

    // WKUserContentController retains its handlers. The bridge must not retain the web view.
    private final class Bridge: NSObject, WKScriptMessageHandler {
        weak var owner: TrackerController?
        init(_ owner: TrackerController) { self.owner = owner }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let owner, message.webView === owner.webView, message.frameInfo.isMainFrame,
                  owner.isTracker(message.frameInfo.request.url ?? owner.webView.url),
                  let string = message.body as? String,
                  let payload = try? JSONDecoder().decode(TrackerMessage.self, from: Data(string.utf8))
            else { return }
            owner.handle(payload)
        }
    }

    private func handle(_ message: TrackerMessage) {
        switch message.action {
        case "export":
            guard let format = message.format, let content = message.content else { return }
            share(content, format: format)
        case "permission", "request":
            Task {
                let status = await alerts.permission(request: message.action == "request")
                send("permissionChanged", status)
            }
        case "test":
            alerts.test()
        case "schedule":
            guard let daily = message.daily, let timer = message.timer, let sound = message.sound else { return }
            alerts.schedule(daily: daily, timer: timer, sound: sound)
        default:
            break
        }
    }

    private func share(_ text: String, format: String) {
        guard format == "json" || format == "ics", presentedViewController == nil else { return }
        let manager = FileManager.default
        let directory = manager.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        let day = TrackerNotifications.localDay(Date())
        let name = format == "json" ? "phd-tracker-\(day).json" : "phd-tracker-reminders.ics"
        let file = directory.appendingPathComponent(name)
        do {
            try manager.createDirectory(at: directory, withIntermediateDirectories: true)
            try Data(text.utf8).write(to: file, options: [.atomic, .completeFileProtection])
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY,
                                                                    width: 1, height: 1)
            sheet.completionWithItemsHandler = { _, _, _, _ in try? manager.removeItem(at: directory) }
            present(sheet, animated: true)
        } catch {
            try? manager.removeItem(at: directory)
            send("error", "Couldn’t prepare this file. Check available space and try again.")
        }
    }
}

struct TrackerMessage: Decodable {
    let action: String
    let format: String?
    let content: String?
    let daily: [DailyReminder]?
    let timer: Double?
    let sound: Bool?
}
