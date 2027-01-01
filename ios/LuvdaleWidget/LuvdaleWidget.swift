import SwiftUI
import WidgetKit

struct LuvdaleSnapshot {
  let title: String
  let mood: String
  let flight: String
  let detail: String
  let dark: Bool
}

struct LuvdaleEntry: TimelineEntry {
  let date: Date
  let snapshot: LuvdaleSnapshot
}

struct LuvdaleProvider: TimelineProvider {
  func placeholder(in context: Context) -> LuvdaleEntry {
    LuvdaleEntry(date: Date(), snapshot: load())
  }

  func getSnapshot(in context: Context, completion: @escaping (LuvdaleEntry) -> Void) {
    completion(LuvdaleEntry(date: Date(), snapshot: load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<LuvdaleEntry>) -> Void) {
    let entry = LuvdaleEntry(date: Date(), snapshot: load())
    completion(Timeline(entries: [entry], policy: .never))
  }

  private func load() -> LuvdaleSnapshot {
    let prefs = UserDefaults(suiteName: "group.com.castmatrix.luvdale")
    return LuvdaleSnapshot(
      title: prefs?.string(forKey: "title") ?? "Luvdale",
      mood: prefs?.string(forKey: "mood") ?? "Open the app to fill this widget",
      flight: prefs?.string(forKey: "flight") ?? "",
      detail: prefs?.string(forKey: "detail") ?? "",
      dark: prefs?.bool(forKey: "dark") ?? false
    )
  }
}

struct LuvdaleWidgetView: View {
  var entry: LuvdaleProvider.Entry

  var body: some View {
    let ink = entry.snapshot.dark
      ? Color(red: 0.98, green: 0.97, blue: 0.95)
      : Color(red: 0.17, green: 0.14, blue: 0.13)
    let muted = entry.snapshot.dark
      ? Color(red: 0.77, green: 0.71, blue: 0.99)
      : Color(red: 0.44, green: 0.44, blue: 0.48)
    let paper = entry.snapshot.dark
      ? Color(red: 0.07, green: 0.07, blue: 0.09)
      : Color(red: 0.98, green: 0.97, blue: 0.95)
    VStack(alignment: .leading, spacing: 4) {
      Text(entry.snapshot.title)
        .font(.headline)
        .foregroundStyle(ink)
      Text(entry.snapshot.mood)
        .font(.subheadline)
        .foregroundStyle(ink)
      if !entry.snapshot.flight.isEmpty {
        Text(entry.snapshot.flight)
          .font(.caption)
          .foregroundStyle(Color(red: 1, green: 0.42, blue: 0.42))
      }
      if !entry.snapshot.detail.isEmpty {
        Text(entry.snapshot.detail)
          .font(.caption2)
          .foregroundStyle(muted)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .padding(16)
    .modifier(LuvdaleWidgetPaper(color: paper))
  }
}

private struct LuvdaleWidgetPaper: ViewModifier {
  let color: Color

  func body(content: Content) -> some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(color, for: .widget)
    } else {
      content.background(color)
    }
  }
}

struct LuvdaleWidget: Widget {
  let kind = "LuvdaleWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: LuvdaleProvider()) { entry in
      LuvdaleWidgetView(entry: entry)
    }
    .configurationDisplayName("Luvdale")
    .description("Names, mood, flight, and the day.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct LuvdaleWidgetBundle: WidgetBundle {
  var body: some Widget {
    LuvdaleWidget()
  }
}
