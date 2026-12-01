namespace mrsexam_backend.Dtos
{
    public sealed class GradeUnicodeConvertPreviewItem
    {
        public string OriginalGradeNo { get; set; } = string.Empty;
        public string ConvertedGradeNo { get; set; } = string.Empty;
        public string? OriginalGradeName { get; set; }
        public string? ConvertedGradeName { get; set; }
        public string? OriginalGradeNameCert { get; set; }
        public string? ConvertedGradeNameCert { get; set; }
        public int FormRefCount { get; set; }
        public bool WillChange { get; set; }
        public bool GradeNoChanges { get; set; }
        public string? Conflict { get; set; }
    }

    public sealed class GradeUnicodeConvertPreviewResponse
    {
        public int TotalGrades { get; set; }
        public int ConvertibleCount { get; set; }
        public int UnchangedCount { get; set; }
        public int ConflictCount { get; set; }
        public IReadOnlyList<GradeUnicodeConvertPreviewItem> Items { get; set; } =
            Array.Empty<GradeUnicodeConvertPreviewItem>();
    }

    public sealed class GradeUnicodeConvertApplyResponse
    {
        public int GradesUpdated { get; set; }
        public int GradeNosRenamed { get; set; }
        public int FormRefsUpdated { get; set; }
        public IReadOnlyList<string> SkippedConflicts { get; set; } = Array.Empty<string>();
        public IReadOnlyList<string> Errors { get; set; } = Array.Empty<string>();
    }
}
