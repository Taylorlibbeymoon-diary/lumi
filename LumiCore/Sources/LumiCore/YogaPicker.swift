import Foundation

public struct YogaVideoInfo: Sendable, Equatable, Identifiable {
    public var id: String
    public var title: String
    public var minutes: Int
    public var styles: Set<YogaStyle>
    public var isFavorite: Bool
    public var lastUsed: Date?

    public init(id: String, title: String, minutes: Int, styles: Set<YogaStyle>,
                isFavorite: Bool = false, lastUsed: Date? = nil) {
        self.id = id
        self.title = title
        self.minutes = minutes
        self.styles = styles
        self.isFavorite = isFavorite
        self.lastUsed = lastUsed
    }
}

/// Picks tonight's video from her own library.
public enum YogaPicker {
    public static func pick(from videos: [YogaVideoInfo], styles: [YogaStyle], maxMinutes: Int? = nil) -> YogaVideoInfo? {
        let pool = maxMinutes.map { m in videos.filter { $0.minutes <= m } } ?? videos
        let candidates = pool.isEmpty ? videos : pool
        func rank(_ v: YogaVideoInfo) -> Int {
            // Earlier styles in the list matter more.
            var score = 0
            for (i, style) in styles.enumerated() where v.styles.contains(style) {
                score += (styles.count - i) * 10
            }
            if v.isFavorite { score += 3 }
            return score
        }
        return candidates.max { a, b in
            let ra = rank(a), rb = rank(b)
            if ra != rb { return ra < rb }
            // Prefer the one she hasn't done in the longest time.
            return (a.lastUsed ?? .distantPast) > (b.lastUsed ?? .distantPast)
        }
    }
}
