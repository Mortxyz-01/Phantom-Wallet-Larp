import UIKit
import UserNotifications

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {

    var window: UIWindow?
    private var rootController: WebViewController?
    private var lastResignedAt: Date?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        UNUserNotificationCenter.current().delegate = self

        let controller = WebViewController()
        self.rootController = controller

        let window = UIWindow(frame: UIScreen.main.bounds)
        window.backgroundColor = .black
        window.rootViewController = controller
        window.makeKeyAndVisible()
        self.window = window
        return true
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        return .portrait
    }

    func applicationWillResignActive(_ application: UIApplication) {
        lastResignedAt = Date()
        rootController?.setPrivacyVeilVisible(true)
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        if lastResignedAt == nil {
            lastResignedAt = Date()
        }
        rootController?.setPrivacyVeilVisible(true)
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        rootController?.setPrivacyVeilVisible(false)
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        rootController?.setPrivacyVeilVisible(false)
        if let resignedAt = lastResignedAt {
            let awayMs = max(0, Int(Date().timeIntervalSince(resignedAt) * 1000))
            lastResignedAt = nil
            rootController?.notifyAppResumed(awayMs: awayMs)
        }
    }

    // Show local notifications as banners with sound even while Phantom is open
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list, .sound])
    }
}
