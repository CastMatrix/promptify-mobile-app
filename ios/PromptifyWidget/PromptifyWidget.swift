import SwiftUI
import WidgetKit

struct PromptifySnapshot {
  let title: String
  let mood: String
  let flight: String
  let detail: String
  let dark: Bool
}

struct PromptifyEntry: TimelineEntry {
  let date: Date
  let snapshot: PromptifySnapshot
}

struct PromptifyProvider: TimelineProvider {
  func placeholder(in context: Context) -> PromptifyEntry {
    PromptifyEntry(date: Date(), snapshot: load())
  }

  func getSnapshot(in context: Context, completion: @escaping (PromptifyEntry) -> Void) {
    completion(PromptifyEntry(date: Date(), snapshot: load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<PromptifyEntry>) -> Void) {
    let entry = PromptifyEntry(date: Date(), snapshot: load())
    completion(Timeline(entries: [entry], policy: .never))
  }

  private func load() -> PromptifySnapshot {
    let prefs = UserDefaults(suiteName: "group.com.castmatrix.promptify")
    return PromptifySnapshot(
      title: prefs?.string(forKey: "title") ?? "Promptify",
      mood: prefs?.string(forKey: "mood") ?? "Open the app to fill this widget",
      flight: prefs?.string(forKey: "flight") ?? "",
      detail: prefs?.string(forKey: "detail") ?? "",
      dark: prefs?.bool(forKey: "dark") ?? false
    )
  }
}

struct PromptifyWidgetView: View {
  var entry: PromptifyProvider.Entry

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
    .modifier(PromptifyWidgetPaper(color: paper))
  }
}

private struct PromptifyWidgetPaper: ViewModifier {
  let color: Color

  func body(content: Content) -> some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(color, for: .widget)
    } else {
      content.background(color)
    }
  }
}

struct PromptifyWidget: Widget {
  let kind = "PromptifyWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: PromptifyProvider()) { entry in
      PromptifyWidgetView(entry: entry)
    }
    .configurationDisplayName("Promptify")
    .description("Names, mood, flight, and the day.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct PromptifyWidgetBundle: WidgetBundle {
  var body: some Widget {
    PromptifyWidget()
  }
}
