namespace mrsexam_backend.Services
{
    public sealed class PraveshikaOptions
    {
        public const string SectionName = "Praveshika";
        // BRD: Praveshika uses exam_no = 3 for grace and result thresholds.
        public int GraceExamNo { get; set; } = 3;
        public int ResultExamNo { get; set; } = 3;
        /// <summary>
        /// PAPER master exam used for min marks. Legacy gen-result read ExamNo=4 when ExamNo=3 had no PAPER rows (OQ-002).
        /// Prefer seeding PAPER for ExamNo=3; this is a fallback source exam.
        /// </summary>
        public int PaperExamNo { get; set; } = 3;
        public int PaperExamFallbackNo { get; set; } = 4;
    }
}