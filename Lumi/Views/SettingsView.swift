import SwiftUI
import SwiftData
import LumiCore

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @Query private var profiles: [Profile]

    var body: some View {
        NavigationStack {
            Group {
                if let profile = profiles.first {
                    SettingsForm(profile: profile)
                } else {
                    ProgressView()
                }
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
            }
        }
    }
}

private struct SettingsForm: View {
    @Bindable var profile: Profile
    private let weekdaySymbols = Calendar.lumi.shortWeekdaySymbols   // index 0 = Sunday

    var body: some View {
        Form {
            Section("You") {
                TextField("Your name (optional)", text: $profile.name)
            }

            Section("Work hours") {
                DatePicker("Start", selection: minutesBinding(\.workStartMinutes), displayedComponents: .hourAndMinute)
                DatePicker("End", selection: minutesBinding(\.workEndMinutes), displayedComponents: .hourAndMinute)
                HStack(spacing: 6) {
                    ForEach([2, 3, 4, 5, 6, 7, 1], id: \.self) { day in
                        let on = profile.workdays.contains(day)
                        Button(String(weekdaySymbols[day - 1].prefix(2))) {
                            if on { profile.workdays.removeAll { $0 == day } } else { profile.workdays.append(day) }
                        }
                        .font(.caption.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 34)
                        .foregroundStyle(on ? .white : Theme.ink)
                        .background(on ? Theme.coral : Theme.softFill, in: Capsule())
                        .buttonStyle(.plain)
                    }
                }
            }

            Section("Reminders") {
                DatePicker("Evening yoga", selection: minutesBinding(\.yogaReminderMinutes), displayedComponents: .hourAndMinute)
            }

            Section {
                ForEach(Joint.allCases, id: \.self) { joint in
                    Toggle(joint.label, isOn: Binding(
                        get: { profile.protectedJoints.contains(joint) },
                        set: { on in
                            var set = profile.protectedJoints
                            if on { set.insert(joint) } else { set.remove(joint) }
                            profile.protectedJoints = set
                        }))
                }
            } header: {
                Text("Joints to protect")
            } footer: {
                Text("Lumi skips moves that load these joints a lot, and always offers a gentler swap.")
            }

            Section {
                Toggle("Cycle-aware suggestions", isOn: $profile.cycleSyncEnabled)
                if profile.cycleSyncEnabled {
                    Stepper("Cycle length: \(profile.cycleLength) days", value: $profile.cycleLength, in: 21...40)
                    DatePicker("Last period started", selection: Binding(
                        get: { profile.lastPeriodStart ?? Date() },
                        set: { profile.lastPeriodStart = $0 }), in: ...Date(), displayedComponents: .date)
                }
            } header: {
                Text("Cycle")
            } footer: {
                Text("Your cycle is one gentle input, never a rule. How you feel always wins. Apple Health cycle data comes in a later update.")
            }

            Section("Voice cues") {
                Toggle("Voice during workouts", isOn: $profile.voiceEnabled)
            }

            Section("Privacy") {
                Label("Everything stays on your phone. No accounts, no ads, no analytics.", systemImage: "lock.fill")
                    .font(.subheadline)
            }
        }
        .scrollContentBackground(.hidden)
        .lumiBackground()
    }

    /// Bridges "minutes after midnight" to a DatePicker.
    private func minutesBinding(_ keyPath: ReferenceWritableKeyPath<Profile, Int>) -> Binding<Date> {
        Binding(
            get: {
                Calendar.current.date(bySettingHour: profile[keyPath: keyPath] / 60,
                                      minute: profile[keyPath: keyPath] % 60, second: 0, of: Date()) ?? Date()
            },
            set: { date in
                let c = Calendar.current.dateComponents([.hour, .minute], from: date)
                profile[keyPath: keyPath] = (c.hour ?? 0) * 60 + (c.minute ?? 0)
            })
    }
}
