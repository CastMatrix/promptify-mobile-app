import Foundation
import WidgetKit

@objc(HomeWidget)
class HomeWidget: NSObject {
  @objc func setSnapshot(_ raw: String) {
    guard
      let data = raw.data(using: .utf8),
      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
    else {
      return
    }
    let prefs = UserDefaults(suiteName: "group.com.castmatrix.promptify")
    prefs?.set(json["title"] as? String ?? "Promptify", forKey: "title")
    prefs?.set(json["mood"] as? String ?? "", forKey: "mood")
    prefs?.set(json["flight"] as? String ?? "", forKey: "flight")
    prefs?.set(json["detail"] as? String ?? "", forKey: "detail")
    prefs?.set(json["dark"] as? Bool ?? false, forKey: "dark")
    WidgetCenter.shared.reloadAllTimelines()
  }

  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }
}
