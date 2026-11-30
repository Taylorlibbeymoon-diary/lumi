import SwiftUI
import SwiftData
import LumiCore

/// The calm list view of today's session. The step-by-step player arrives in phase 4.
struct SessionDetailView: View {
    let plan: DayPlan
    let session: SessionPlan
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @State private var askFeel = false

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Chip(text: session.level.label, color: Theme.color(for: plan.level))
                            Chip(text: "\(session.minutes.lowerBound)–\(session.minutes.upperBound) min", color: Theme.inkSoft)
                        }
                        if let note = session.note {
                            Text(note).font(.subheadline).foregroundStyle(Theme.inkSoft)
                        }
                    }
                    .listRowBackground(Color.clear)
                }

                ForEach(session.blocks) { block in
                    Section(block.title) {
                        ForEach(block.items) { item in
                            ItemRow(item: item, level: plan.level)
                        }
                    }
                }

                Section {
                    Button("I did it 🌟") { askFeel = true }
                        .buttonStyle(PrimaryButtonStyle(color: Theme.color(for: session.type)))
                        .listRowBackground(Color.clear)
                    Text("Ending early is always fine. Whatever you did counts.")
                        .font(.footnote).foregroundStyle(Theme.inkSoft)
                        .listRowBackground(Color.clear)
                }
            }
            .scrollContentBackground(.hidden)
            .lumiBackground()
            .navigationTitle(session.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } }
            }
            .confirmationDialog("How do you feel now?", isPresented: $askFeel, titleVisibility: .visible) {
                ForEach(FeelAfter.allCases, id: \.self) { feel in
                    Button("\(feel.emoji) \(feel.label)") { finish(feel) }
                }
            }
        }
    }

    private func finish(_ feel: FeelAfter) {
        LumiStore(context: context).logSession(
            type: session.type, level: session.level, minutes: session.minutes.upperBound, feel: feel,
            plan: plan, template: session.strengthTemplate)
        dismiss()
    }
}

private struct ItemRow: View {
    let item: SessionItem
    let level: Level
    @Environment(\.modelContext) private var context
    @State private var showSwap = false

    private var info: ExerciseInfo? { item.exerciseID.flatMap(ExerciseLibrary.byID) }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline) {
                Text(item.name).font(.headline)
                Spacer()
                Text(item.detail).font(.subheadline.monospacedDigit()).foregroundStyle(Theme.inkSoft)
            }
            if !item.cue.isEmpty {
                Text(item.cue).font(.subheadline).foregroundStyle(Theme.inkSoft)
            }
            if let info, info.usesWeight, let range = item.repRange {
                let advice = Progression.advise(
                    exercise: info,
                    sets: LumiStore(context: context).setLogs(for: info.id).map(\.asLoggedSet),
                    repRange: range, level: level)
                Label(advice.message, systemImage: "leaf.fill")
                    .font(.caption).foregroundStyle(Theme.leaf)
            }
            if let swapID = info?.gentlerSwapID, let swap = ExerciseLibrary.byID(swapID) {
                Button { withAnimation { showSwap.toggle() } } label: {
                    Label(showSwap ? "Gentler option: \(swap.name)" : "Gentler option",
                          systemImage: "arrow.triangle.swap")
                        .font(.caption.weight(.semibold))
                }
                .buttonStyle(.borderless)
                if showSwap {
                    Text(swap.cues).font(.caption).foregroundStyle(Theme.inkSoft)
                }
            }
        }
        .padding(.vertical, 4)
    }
}
