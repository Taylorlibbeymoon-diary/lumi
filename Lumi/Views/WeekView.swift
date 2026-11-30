import SwiftUI
import SwiftData
import LumiCore

/// A soft 7-day strip. Days with nothing simply stay quiet; there is no "missed" anything.
struct WeekView: View {
    @Query(sort: \Session.start) private var sessions: [Session]
    @Query(sort: \BikramClass.date) private var classes: [BikramClass]
    private let calendar = Calendar.lumi

    private var weekDays: [Date] {
        let start = calendar.dateInterval(of: .weekOfYear, for: Date())?.start ?? calendar.startOfDay(for: Date())
        return (0..<7).compactMap { calendar.date(byAdding: .day, value: $0, to: start) }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    strip
                    moments
                    plannerTeaser
                }
                .padding(20)
                .foregroundStyle(Theme.ink)
            }
            .lumiBackground()
            .navigationTitle("This week")
        }
    }

    private var strip: some View {
        HStack(spacing: 6) {
            ForEach(weekDays, id: \.self) { day in
                let isToday = calendar.isDateInToday(day)
                let done = sessions.filter { calendar.isDate($0.start, inSameDayAs: day) }
                let bikram = classes.contains { calendar.isDate($0.date, inSameDayAs: day) && $0.status != "skipped" }
                VStack(spacing: 8) {
                    Text(day.formatted(.dateTime.weekday(.narrow)))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(isToday ? Theme.coral : Theme.inkSoft)
                    Text(day.formatted(.dateTime.day()))
                        .font(.subheadline.weight(isToday ? .bold : .regular))
                    VStack(spacing: 3) {
                        ForEach(done.prefix(3)) { s in
                            Circle().fill(Theme.color(for: s.type)).frame(width: 8, height: 8)
                        }
                        if bikram && !done.contains(where: { $0.type == .bikram }) {
                            Circle().strokeBorder(Theme.color(for: .bikram), lineWidth: 1.5).frame(width: 8, height: 8)
                        }
                    }
                    .frame(height: 30, alignment: .top)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(isToday ? Theme.softFill : .clear, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
        }
        .lumiCard()
    }

    private var moments: some View {
        let thisWeek = sessions.filter { s in weekDays.contains { calendar.isDate(s.start, inSameDayAs: $0) } }
        return VStack(alignment: .leading, spacing: 10) {
            Text("Moments").font(.headline)
            if thisWeek.isEmpty {
                Text("Your week is wide open. Every bit of movement will show up here.")
                    .font(.subheadline).foregroundStyle(Theme.inkSoft)
            } else {
                ForEach(thisWeek.reversed()) { s in
                    HStack {
                        Image(systemName: s.type.symbol).foregroundStyle(Theme.color(for: s.type)).frame(width: 24)
                        VStack(alignment: .leading) {
                            Text(s.type.label).font(.subheadline.weight(.semibold))
                            Text(s.start.formatted(.dateTime.weekday(.wide)))
                                .font(.caption).foregroundStyle(Theme.inkSoft)
                        }
                        Spacer()
                        if let f = s.feelAfter { Text(f.emoji) }
                    }
                }
            }
        }
        .lumiCard()
    }

    private var plannerTeaser: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label("Plan my Bikram week", systemImage: "flame.fill").font(.headline)
            Text("Coming soon: every Sunday evening, Lumi will suggest two or three classes that fit your week.")
                .font(.subheadline).foregroundStyle(Theme.inkSoft)
        }
        .lumiCard()
    }
}
