namespace mrsexam_backend.Dtos
{
    public sealed class PanditFormUnicodeConvertPreviewItem
    {
        public short RollNo { get; set; }
        public short SessionNo { get; set; }
        public string? OriginalName { get; set; }
        public string? ConvertedName { get; set; }
        public string? OriginalFormCentre { get; set; }
        public string? ConvertedFormCentre { get; set; }
        public string? OriginalExamCentre { get; set; }
        public string? ConvertedExamCentre { get; set; }
        public string? OriginalAdd1 { get; set; }
        public string? ConvertedAdd1 { get; set; }
        public string? OriginalAdd2 { get; set; }
        public string? ConvertedAdd2 { get; set; }
        public string? OriginalAdd3 { get; set; }
        public string? ConvertedAdd3 { get; set; }
        public string? OriginalResult { get; set; }
        public string? ConvertedResult { get; set; }
        public bool WillChange { get; set; }
        public string? Conflict { get; set; }
    }

    public sealed class PanditFormUnicodeConvertPreviewResponse
    {
        public int TotalRows { get; set; }
        public int ConvertibleCount { get; set; }
        public int UnchangedCount { get; set; }
        public int ConflictCount { get; set; }
        public int SampleLimit { get; set; }
        public IReadOnlyList<PanditFormUnicodeConvertPreviewItem> Items { get; set; } =
            Array.Empty<PanditFormUnicodeConvertPreviewItem>();
    }

    public sealed class PanditFormUnicodeConvertApplyResponse
    {
        public int RowsUpdated { get; set; }
        public int NamesUpdated { get; set; }
        public int FormCentresUpdated { get; set; }
        public int ExamCentresUpdated { get; set; }
        public int AddressesUpdated { get; set; }
        public int ResultsUpdated { get; set; }
        public int SkippedConflicts { get; set; }
        public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    }
}
