import SwiftUI
import SwiftData
import LumiCore

/// Anything outside the plan: a spontaneous swim, a beach walk, a class at the other gym. It always counts.
struct LogSomethingView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss

    @State private var type: MovementType = .walk
    @State private var minutes = 30
    @State private var level: Level = .steady
    @State private var place = ""
    @State private var feel: FeelAfter?
    @State private var note = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("What did you do?") {
                    Picker("Movement", selection: $type) {
                        ForEach(MovementType.allCases, id: \.self) { t in
                            Label(t.label, systemImage: t.symbol).tag(t)
                        }
                    }
                    Stepper("\(minutes) minutes", value: $minutes, in: 5...180, step: 5)
                    Picker("How it felt", selection: $level) {
                        ForEach(Level.allCases, id: \.self) { Text($0.label).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    TextField("Where (optional)", text: $place)
                }
                Section("How do you feel now?") {
                    HStack {
                        ForEach(FeelAfter.allCases, id: \.self) { f in
                            TapTile(isSelected: feel == f, tint: Theme.peach) { feel = f } label: {
                                VStack { Text(f.emoji).font(.title2); Text(f.label).font(.caption) }
                            }
                        }
                    }
                    .listRowBackground(Color.clear)
                }
                Section {
                    TextField("Note (optional)", text: $note, axis: .vertical)
                }
            }
            .scrollContentBackground(.hidden)
            .lumiBackground()
            .navigationTitle("Log something")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        LumiStore(context: context).logSession(
                            type: type, level: level, minutes: minutes, feel: feel,
                            place: place, note: note)
                        dismiss()
                    }
                    .bold()
                }
            }
        }
    }
}
