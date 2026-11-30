import SwiftUI
import SwiftData
import LumiCore

struct LibraryView: View {
    enum Section_: String, CaseIterable { case moves = "Moves", yoga = "Yoga", places = "Places" }
    @State private var section: Section_ = .moves

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                Picker("Section", selection: $section) {
                    ForEach(Section_.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 20)
                .padding(.vertical, 8)

                switch section {
                case .moves: MovesList()
                case .yoga: YogaList()
                case .places: PlacesList()
                }
            }
            .lumiBackground()
            .navigationTitle("Library")
        }
    }
}

// MARK: - Moves

private struct MovesList: View {
    @Query(sort: \Exercise.name) private var exercises: [Exercise]
    @State private var favoritesOnly = false

    var body: some View {
        List {
            Toggle("Favorites only", isOn: $favoritesOnly)
            ForEach(MuscleGroup.allCases, id: \.self) { group in
                let items = exercises.filter { $0.muscle == group && (!favoritesOnly || $0.isFavorite) }
                if !items.isEmpty {
                    Section(group.label) {
                        ForEach(items) { ex in
                            NavigationLink { ExerciseDetail(exercise: ex) } label: {
                                HStack {
                                    Text(ex.name)
                                    Spacer()
                                    if ex.isFavorite { Image(systemName: "heart.fill").foregroundStyle(Theme.coral) }
                                }
                            }
                        }
                    }
                }
            }
        }
        .scrollContentBackground(.hidden)
    }
}

struct ExerciseDetail: View {
    @Bindable var exercise: Exercise
    @Query private var profiles: [Profile]

    private var profile: Profile? { profiles.first }
    private var hasHeavyLoad: Bool { max(exercise.loadLowBack, exercise.loadKnees, exercise.loadShoulders) >= 2 }

    var body: some View {
        List {
            Section("How to") { Text(exercise.cues) }
            Section("Gentle on your joints") {
                loadRow(.lowBack, exercise.loadLowBack)
                loadRow(.knees, exercise.loadKnees)
                loadRow(.shouldersNeck, exercise.loadShoulders)
            }
            if let swapKey = exercise.gentlerSwapKey, let swap = ExerciseLibrary.byID(swapKey) {
                Section("Gentler swap") {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(swap.name).font(.headline)
                        Text(swap.cues).font(.subheadline).foregroundStyle(Theme.inkSoft)
                    }
                }
            }
            Section {
                Toggle("Favorite", isOn: $exercise.isFavorite)
                if hasHeavyLoad, let profile {
                    Toggle("This move feels fine for me", isOn: Binding(
                        get: { profile.movesMarkedFine.contains(exercise.key) },
                        set: { on in
                            if on { profile.movesMarkedFine.append(exercise.key) }
                            else { profile.movesMarkedFine.removeAll { $0 == exercise.key } }
                        }))
                }
            } footer: {
                if hasHeavyLoad {
                    Text("Lumi leaves this move out by default. Turn this on if it feels good for your body.")
                }
            }
        }
        .scrollContentBackground(.hidden)
        .lumiBackground()
        .navigationTitle(exercise.name)
    }

    private func loadRow(_ joint: Joint, _ value: Int) -> some View {
        HStack {
            Text(joint.label)
            Spacer()
            Text(["Easy", "Some", "A lot"][min(2, max(0, value))])
                .foregroundStyle(value == 0 ? Theme.leaf : (value == 1 ? Theme.gold : Theme.coral))
        }
    }
}

// MARK: - Yoga

private struct YogaList: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \YogaVideo.addedAt, order: .reverse) private var videos: [YogaVideo]
    @State private var showAdd = false

    var body: some View {
        List {
            if videos.isEmpty {
                Text("Paste links to the YouTube classes you love. Lumi will suggest one each evening that fits your day.")
                    .foregroundStyle(Theme.inkSoft)
            }
            ForEach(videos) { v in
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(v.title).font(.headline)
                        Spacer()
                        Button { v.isFavorite.toggle() } label: {
                            Image(systemName: v.isFavorite ? "heart.fill" : "heart")
                        }
                        .buttonStyle(.borderless)
                        .foregroundStyle(Theme.coral)
                    }
                    Text("\(v.minutes) min · " + v.styles.map(\.label).sorted().joined(separator: ", "))
                        .font(.caption).foregroundStyle(Theme.inkSoft)
                }
            }
            .onDelete { idx in for i in idx { context.delete(videos[i]) } }

            Button { showAdd = true } label: { Label("Add video", systemImage: "plus") }
        }
        .scrollContentBackground(.hidden)
        .sheet(isPresented: $showAdd) { AddYogaVideoView() }
    }
}

struct AddYogaVideoView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @State private var url = ""
    @State private var title = ""
    @State private var minutes = 30
    @State private var styles: Set<YogaStyle> = []

    private var isValid: Bool {
        guard let u = URL(string: url.trimmingCharacters(in: .whitespaces)), let host = u.host() else { return false }
        return host.contains("youtube.com") || host.contains("youtu.be")
    }

    var body: some View {
        NavigationStack {
            Form {
                TextField("YouTube link", text: $url)
                    .keyboardType(.URL)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Title", text: $title)
                Stepper("\(minutes) minutes", value: $minutes, in: 5...120, step: 5)
                Section("Style") {
                    ForEach(YogaStyle.allCases, id: \.self) { s in
                        Button {
                            if styles.contains(s) { styles.remove(s) } else { styles.insert(s) }
                        } label: {
                            HStack {
                                Text(s.label).foregroundStyle(Theme.ink)
                                Spacer()
                                if styles.contains(s) { Image(systemName: "checkmark").foregroundStyle(Theme.coral) }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Add a video")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        let name = title.isEmpty ? "Yoga class" : title
                        context.insert(YogaVideo(url: url.trimmingCharacters(in: .whitespaces), title: name,
                                                 minutes: minutes, styles: Array(styles)))
                        dismiss()
                    }
                    .disabled(!isValid)
                }
            }
        }
    }
}

// MARK: - Places

private struct PlacesList: View {
    @Query private var profiles: [Profile]
    @State private var newPlace = ""

    var body: some View {
        List {
            if let profile = profiles.first {
                Section("Places and equipment") {
                    ForEach(profile.equipment, id: \.self) { Text($0) }
                        .onDelete { profile.equipment.remove(atOffsets: $0) }
                    HStack {
                        TextField("Add a place or piece of kit", text: $newPlace)
                        Button("Add") {
                            profile.equipment.append(newPlace)
                            newPlace = ""
                        }
                        .disabled(newPlace.trimmingCharacters(in: .whitespaces).isEmpty)
                    }
                }
            }
        }
        .scrollContentBackground(.hidden)
    }
}
