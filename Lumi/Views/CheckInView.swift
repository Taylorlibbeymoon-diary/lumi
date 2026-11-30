import SwiftUI
import SwiftData
import LumiCore

/// About ten seconds: sensible defaults are preselected so "Done" works with one tap.
struct CheckInView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss

    @State private var energy = 3
    @State private var mood: Mood?
    @State private var sleep: SleepFeel = .okay
    @State private var body_: Set<BodyTag> = []
    @State private var time: TimeAvailable = .fortyFive
    @State private var note = ""
    @State private var showNote = false

    private let columns3 = Array(repeating: GridItem(.flexible(), spacing: 10), count: 3)
    private let columns4 = Array(repeating: GridItem(.flexible(), spacing: 10), count: 4)
    private let columns5 = Array(repeating: GridItem(.flexible(), spacing: 8), count: 5)

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 26) {
                    header

                    section("Energy") {
                        LazyVGrid(columns: columns5, spacing: 8) {
                            ForEach(1...5, id: \.self) { value in
                                TapTile(isSelected: energy == value, tint: Theme.gold) { energy = value } label: {
                                    VStack(spacing: 4) {
                                        Image(systemName: energySymbol(value)).font(.title3)
                                        Text("\(value)").font(.caption.weight(.semibold))
                                    }
                                }
                                .accessibilityLabel("Energy \(value) of 5")
                            }
                        }
                    }

                    section("Mood") {
                        LazyVGrid(columns: columns3, spacing: 10) {
                            ForEach(Mood.allCases, id: \.self) { m in
                                TapTile(isSelected: mood == m, tint: Theme.peach) { mood = (mood == m) ? nil : m } label: {
                                    VStack(spacing: 2) {
                                        Text(m.emoji).font(.title2)
                                        Text(m.label).font(.subheadline.weight(.medium))
                                    }
                                }
                            }
                        }
                    }

                    section("Sleep") {
                        LazyVGrid(columns: columns3, spacing: 10) {
                            ForEach(SleepFeel.allCases, id: \.self) { s in
                                TapTile(isSelected: sleep == s, tint: Theme.sky) { sleep = s } label: {
                                    VStack(spacing: 2) {
                                        Image(systemName: sleepSymbol(s)).font(.title3)
                                        Text(s.label).font(.subheadline.weight(.medium))
                                    }
                                }
                            }
                        }
                    }

                    section("Body", hint: "Tap any that fit") {
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: 10)], spacing: 10) {
                            ForEach(BodyTag.allCases, id: \.self) { tag in
                                TapTile(isSelected: body_.contains(tag), tint: Theme.coral) { toggle(tag) } label: {
                                    Text(tag.label).font(.subheadline.weight(.medium))
                                }
                            }
                        }
                    }

                    section("Time today") {
                        LazyVGrid(columns: columns4, spacing: 10) {
                            ForEach(TimeAvailable.allCases, id: \.self) { t in
                                TapTile(isSelected: time == t, tint: Theme.leaf) { time = t } label: {
                                    Text(t.label).font(.subheadline.weight(.semibold))
                                }
                            }
                        }
                    }

                    if showNote {
                        TextField("Anything on your mind?", text: $note, axis: .vertical)
                            .lineLimit(2...4)
                            .padding(14)
                            .background(Theme.card, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                    } else {
                        Button { withAnimation { showNote = true } } label: {
                            Label("Add a note", systemImage: "square.and.pencil")
                        }
                        .font(.subheadline)
                        .foregroundStyle(Theme.inkSoft)
                    }

                    Button("Done", action: save)
                        .buttonStyle(PrimaryButtonStyle())
                        .padding(.top, 4)
                }
                .padding(20)
                .foregroundStyle(Theme.ink)
            }
            .background(Theme.morning.ignoresSafeArea())
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Skip", action: skip).foregroundStyle(Theme.inkSoft)
                }
            }
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(greeting).font(.largeTitle.bold())
            Text("How are you feeling?").font(.title3).foregroundStyle(Theme.inkSoft)
        }
    }

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: Date())
        switch hour {
        case 5..<12: return "Good morning ☀️"
        case 12..<17: return "Hi there 🌤️"
        default: return "Good evening 🌙"
        }
    }

    @ViewBuilder
    private func section<Content: View>(_ title: String, hint: String? = nil,
                                        @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text(title).font(.headline)
                if let hint { Text(hint).font(.caption).foregroundStyle(Theme.inkSoft) }
            }
            content()
        }
    }

    private func toggle(_ tag: BodyTag) {
        if body_.contains(tag) { body_.remove(tag) } else { body_.insert(tag) }
    }

    private func energySymbol(_ v: Int) -> String {
        ["battery.0percent", "battery.25percent", "battery.50percent", "battery.75percent", "battery.100percent"][v - 1]
    }

    private func sleepSymbol(_ s: SleepFeel) -> String {
        switch s {
        case .rested: "sun.horizon.fill"
        case .okay: "cloud.sun.fill"
        case .tired: "moon.zzz.fill"
        }
    }

    private func save() {
        let store = LumiStore(context: context)
        store.saveCheckIn(energy: energy, mood: mood, sleep: sleep, body: body_, time: time,
                          note: note.trimmingCharacters(in: .whitespacesAndNewlines))
        store.makeTodaysPlan()
        dismiss()
    }

    /// Skipping is fine: she still gets a kind, middle-of-the-road plan.
    private func skip() {
        let store = LumiStore(context: context)
        store.saveCheckIn(energy: 3, mood: nil, sleep: .okay, body: [], time: .thirty, note: "", skipped: true)
        store.makeTodaysPlan()
        dismiss()
    }
}

#Preview {
    CheckInView()
        .modelContainer(for: LumiSchema.models, inMemory: true)
}
