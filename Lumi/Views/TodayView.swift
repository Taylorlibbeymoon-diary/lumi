import SwiftUI
import SwiftData
import LumiCore

struct TodayView: View {
    @Binding var showCheckIn: Bool
    @Environment(\.modelContext) private var context
    @Environment(\.openURL) private var openURL
    @Query(sort: \DayPlan.date, order: .reverse) private var plans: [DayPlan]
    @Query(sort: \YogaVideo.addedAt) private var videos: [YogaVideo]
    @Query(sort: \Session.start, order: .reverse) private var sessions: [Session]
    @Query private var profiles: [Profile]

    @State private var showSession = false
    @State private var showLog = false
    @State private var showSettings = false
    @State private var showNotTodayOffer = false

    private var store: LumiStore { LumiStore(context: context) }
    private var todayPlan: DayPlan? { plans.first { Calendar.lumi.isDateInToday($0.date) } }
    private var todaysSessions: [Session] { sessions.filter { Calendar.lumi.isDateInToday($0.start) } }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    greeting

                    if let plan = todayPlan, let result = plan.result {
                        if plan.response == .notToday {
                            restCard(plan)
                        } else {
                            planCard(plan, result: result)
                        }
                        if !todaysSessions.isEmpty { doneCard }
                        walkBreaksCard(target: result.walkBreakTarget)
                        yogaCard(styles: result.yogaStyles)
                        if let bikram = store.bikramClass(), result.main.type != .bikram {
                            bikramCard(bikram)
                        }
                    } else {
                        checkInPrompt
                    }

                    Button { showLog = true } label: {
                        Label("Log something I did", systemImage: "plus.circle.fill")
                    }
                    .buttonStyle(SoftButtonStyle())
                    .padding(.top, 4)
                }
                .padding(20)
                .foregroundStyle(Theme.ink)
            }
            .lumiBackground()
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { showSettings = true } label: { Image(systemName: "gearshape") }
                        .accessibilityLabel("Settings")
                }
                ToolbarItem(placement: .topBarLeading) {
                    Button { showCheckIn = true } label: { Image(systemName: "heart.text.square") }
                        .accessibilityLabel("Check in again")
                }
            }
            .sheet(isPresented: $showSession) {
                if let plan = todayPlan, let result = plan.result {
                    SessionDetailView(plan: plan, session: result.main)
                }
            }
            .sheet(isPresented: $showLog) { LogSomethingView() }
            .sheet(isPresented: $showSettings) { SettingsView() }
            .confirmationDialog("No problem at all.", isPresented: $showNotTodayOffer, titleVisibility: .visible) {
                Button("A 10-minute walk sounds nice") { if let p = todayPlan { store.acceptShortAlternative(p) } }
                Button("Not today, thanks") { if let p = todayPlan { store.notToday(p) } }
            } message: {
                Text(PlanEngine.notTodayOffer)
            }
        }
    }

    // MARK: Sections

    private var greeting: some View {
        let hour = Calendar.current.component(.hour, from: Date())
        let hello = switch hour {
        case 5..<12: "Good morning"
        case 12..<17: "Good afternoon"
        default: "Good evening"
        }
        let name = profiles.first?.name ?? ""
        return VStack(alignment: .leading, spacing: 4) {
            Text(name.isEmpty ? hello : "\(hello), \(name)").font(.largeTitle.bold())
            Text(Date.now.formatted(.dateTime.weekday(.wide).month().day()))
                .font(.subheadline).foregroundStyle(Theme.inkSoft)
        }
    }

    private func planCard(_ plan: DayPlan, result: DayPlanResult) -> some View {
        let main = result.main
        let tint = Theme.color(for: main.type)
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                Image(systemName: main.type.symbol)
                    .font(.title2)
                    .foregroundStyle(.white)
                    .frame(width: 52, height: 52)
                    .background(tint, in: Circle())
                VStack(alignment: .leading, spacing: 4) {
                    Text("Today's movement").font(.caption).foregroundStyle(Theme.inkSoft)
                    Text(main.title).font(.title3.bold())
                }
                Spacer()
            }
            HStack(spacing: 8) {
                Chip(text: result.level.label, color: Theme.color(for: result.level))
                Chip(text: minutesText(main.minutes), color: Theme.inkSoft)
                if main.type == .strength, let first = main.blocks.first(where: { $0.title == "Main moves" }) {
                    Chip(text: "\(first.items.count) moves", color: Theme.inkSoft)
                }
            }
            Text(result.reason)
                .font(.body)
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)

            Button { showSession = true } label: {
                Label(plan.response == .accepted ? "See it again" : "Start", systemImage: "play.fill")
            }
            .buttonStyle(PrimaryButtonStyle(color: tint))

            HStack(spacing: 8) {
                Button("Swap") { withAnimation(.spring) { store.swap(plan) } }
                Button("Gentler") { withAnimation(.spring) { store.gentler(plan) } }
                Button("Not today") { showNotTodayOffer = true }
            }
            .buttonStyle(SoftButtonStyle())
        }
        .lumiCard()
        .overlay(alignment: .topTrailing) {
            Circle().fill(Theme.sunrise).frame(width: 90, height: 90).blur(radius: 30).opacity(0.35)
                .offset(x: 10, y: -20).allowsHitTesting(false)
        }
    }

    private func restCard(_ plan: DayPlan) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Rest is part of it 🌙").font(.title3.bold())
            Text("Enjoy your day. Lumi will have something kind ready tomorrow.")
                .foregroundStyle(Theme.inkSoft)
            Button("Actually, show me something") {
                withAnimation { plan.response = .pending }
            }
            .buttonStyle(SoftButtonStyle())
        }
        .lumiCard()
    }

    private var doneCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("You moved today ✨").font(.headline)
            ForEach(todaysSessions) { s in
                HStack {
                    Image(systemName: s.type.symbol).foregroundStyle(Theme.color(for: s.type))
                    Text(s.type.label)
                    Spacer()
                    Text("\(s.durationMinutes) min").foregroundStyle(Theme.inkSoft)
                    if let f = s.feelAfter { Text(f.emoji) }
                }
                .font(.subheadline)
            }
        }
        .lumiCard()
    }

    private func walkBreaksCard(target: Int) -> some View {
        HStack(spacing: 14) {
            Image(systemName: "figure.walk")
                .font(.title2).foregroundStyle(Theme.gold)
                .frame(width: 44, height: 44)
                .background(Theme.gold.opacity(0.15), in: Circle())
            VStack(alignment: .leading, spacing: 2) {
                if target > 0 {
                    Text("\(target) little walk breaks").font(.headline)
                    Text("A few minutes between sitting stretches. Lumi will nudge softly.")
                        .font(.subheadline).foregroundStyle(Theme.inkSoft)
                } else {
                    Text("No work today").font(.headline)
                    Text("Any walk outside is a lovely bonus.").font(.subheadline).foregroundStyle(Theme.inkSoft)
                }
            }
        }
        .lumiCard()
    }

    private func yogaCard(styles: [YogaStyle]) -> some View {
        let pick = YogaPicker.pick(from: videos.map(\.info), styles: styles)
        let video = pick.flatMap { p in videos.first { $0.url == p.id } }
        return VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 14) {
                Image(systemName: "moon.stars.fill")
                    .font(.title2).foregroundStyle(Theme.sky)
                    .frame(width: 44, height: 44)
                    .background(Theme.sky.opacity(0.15), in: Circle())
                VStack(alignment: .leading, spacing: 2) {
                    Text("Tonight's yoga").font(.caption).foregroundStyle(Theme.inkSoft)
                    Text(video?.title ?? (styles.first.map { "\($0.label) yoga" } ?? "Evening yoga"))
                        .font(.headline)
                }
            }
            if let video, let url = URL(string: video.url) {
                Button {
                    video.timesUsed += 1
                    video.lastUsed = Date()
                    openURL(url)   // opens in the YouTube app when it's installed
                } label: {
                    Label("Open in YouTube · \(video.minutes) min", systemImage: "play.rectangle.fill")
                }
                .buttonStyle(SoftButtonStyle())
            } else {
                Text("Save a favorite video in Library and Lumi will suggest one that fits your day.")
                    .font(.subheadline).foregroundStyle(Theme.inkSoft)
            }
        }
        .lumiCard()
    }

    private func bikramCard(_ c: BikramClass) -> some View {
        HStack(spacing: 14) {
            Image(systemName: "flame.fill").font(.title2).foregroundStyle(Theme.color(for: .bikram))
            Text("Bikram at \(c.time)").font(.headline)
        }
        .lumiCard()
    }

    private var checkInPrompt: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("How are you today?").font(.title3.bold())
            Text("A ten-second check-in and Lumi will offer one kind plan.")
                .foregroundStyle(Theme.inkSoft)
            Button("Check in") { showCheckIn = true }.buttonStyle(PrimaryButtonStyle())
        }
        .lumiCard()
    }

    private func minutesText(_ r: ClosedRange<Int>) -> String {
        r.lowerBound == r.upperBound ? "\(r.lowerBound) min" : "\(r.lowerBound)–\(r.upperBound) min"
    }
}
