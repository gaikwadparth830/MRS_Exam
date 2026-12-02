namespace mrsexam_backend.Dtos
{
    public sealed class SessionUnicodeConvertPreviewItem
    {
        public int SessionNo { get; set; }
        public string? OriginalMonth { get; set; }
        public string? ConvertedMonth { get; set; }
        public bool WillChange { get; set; }
    }

    public sealed class SessionUnicodeConvertPreviewResponse
    {
        public int TotalSessions { get; set; }
        public int ConvertibleCount { get; set; }
        public int UnchangedCount { get; set; }
        public IReadOnlyList<SessionUnicodeConvertPreviewItem> Items { get; set; } =
            Array.Empty<SessionUnicodeConvertPreviewItem>();
    }

    public sealed class SessionUnicodeConvertApplyResponse
    {
        public int SessionsUpdated { get; set; }
        public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    }
}
