using System.ComponentModel.DataAnnotations;

namespace mrsexam_backend.Dtos
{
    public sealed class CandidateWriteRequest
    {
        [Required]
        [MaxLength(60)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [RegularExpression("^[MmFf]$")]
        public string Gender { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string FormCentre { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string ExamCentre { get; set; } = string.Empty;

        public string? UserId { get; set; }
    }

    public sealed class InsertBetweenRequest
    {
        [Required]
        public int PreviousSrNo { get; set; }

        [Required]
        public CandidateWriteRequest Candidate { get; set; } = new();
    }

    public sealed class BatchInsertDto
    {
        [Required]
        [MaxLength(50)]
        public string CentreCode { get; set; } = string.Empty;

        [Required]
        public int RegionNo { get; set; }

        [Required]
        public int StartRollNo { get; set; }

        [Required]
        public int EndRollNo { get; set; }

        public string? StartName { get; set; }

        public string? EndName { get; set; }

        public string? UserId { get; set; }
    }

    /// <summary>Supervisor cleanup of Batch Insert placeholder rows (name = "-").</summary>
    public sealed class DashNameDeleteRequest
    {
        [Required]
        public List<int> SrNos { get; set; } = new();
    }

    public sealed class PraveenDashNameDeleteRequest
    {
        [Required]
        public List<PraveenDashNameKey> Keys { get; set; } = new();
    }

    public sealed class PraveenDashNameKey
    {
        public short RollNo { get; set; }
        public int RegionNo { get; set; }
    }

    public sealed class PanditDashNameDeleteRequest
    {
        [Required]
        public List<short> RollNos { get; set; } = new();
    }

    public sealed class CentreResolveDto
    {
        public string CentreNo { get; set; } = string.Empty;
        public string? CentreName { get; set; }
        public string? City { get; set; }
        public string? Display { get; set; }
        public string? DistrictName { get; set; }
        public int? RegionNo { get; set; }
        public string? RegionName { get; set; }
        public bool IsClosed { get; set; }
    }

    public sealed class CurrentSessionDto
    {
        public int SessionNo { get; set; }
        public string? Month { get; set; }
        public string? Defa { get; set; }
        public string? Backup { get; set; }
        public string? ResgenBalbodhini { get; set; }
        public string? ResgenPrathamik { get; set; }
        public string? ResgenPraveshika { get; set; }
        public string? ResgenSubodh { get; set; }
        public string? ResgenPrabodh { get; set; }
        public string? ResgenPraveen { get; set; }
        public string? ResgenPandit { get; set; }
        public string? ResgenSambhashan { get; set; }
        /// <summary>Balbodhini result lock (backward compatible).</summary>
        public bool IsLocked { get; set; }
        /// <summary>Prathamik result lock (resgen_prathamik = Y).</summary>
        public bool IsLockedPrathamik { get; set; }
        /// <summary>Praveshika result lock (resgen_praveshika = Y).</summary>
        public bool IsLockedPraveshika { get; set; }
        /// <summary>Subodh result lock (resgen_subodh = Y).</summary>
        public bool IsLockedSubodh { get; set; }
        /// <summary>Prabodh result lock (resgen_prabodh = Y).</summary>
        public bool IsLockedPrabodh { get; set; }
        /// <summary>Praveen result lock (resgen_praveen = Y).</summary>
        public bool IsLockedPraveen { get; set; }
        /// <summary>Pandit result lock (resgen_pandit = Y).</summary>
        public bool IsLockedPandit { get; set; }
        /// <summary>Sambhashan result lock (resgen_sambhashan = Y).</summary>
        public bool IsLockedSambhashan { get; set; }
        public bool IsBackup { get; set; }
        public DateTime? ResultDate { get; set; }
    }

    public sealed class LoginResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public string? UserId { get; set; }
        public string? UserKey { get; set; }
        public string? AccessToken { get; set; }
        public bool IsSupervisor { get; set; }
    }

    public class RollPreviewRequest
    {
        [Required]
        public int SeatRegionNo { get; set; }

        [Required]
        [MaxLength(50)]
        public string FormCentre { get; set; } = string.Empty;

        [Required]
        public int FirstRollNo { get; set; }

        [Required]
        public int LastRollNo { get; set; }
    }

    public sealed class RollCommitRequest : RollPreviewRequest
    {
        [Required]
        public bool Confirmed { get; set; }
    }

    public sealed class RollPreviewResponse
    {
        public int FormCount { get; set; }
        public int RollCount { get; set; }
        public string? LastCandidateName { get; set; }
        public IReadOnlyList<RollAssignmentRow> Assignments { get; set; } = Array.Empty<RollAssignmentRow>();
    }

    public sealed class RollAssignmentRow
    {
        public int SrNo { get; set; }
        public string? Name { get; set; }
        public int RollNo { get; set; }
    }

    public sealed class AurRollRequest
    {
        [Required]
        public int SeatRegionNo { get; set; }

        [Required]
        [MaxLength(50)]
        public string FormCentre { get; set; } = string.Empty;

        public bool Confirmed { get; set; }
    }

    public sealed class ClearRollRequest
    {
        [Required]
        [MaxLength(50)]
        public string FormCentre { get; set; } = string.Empty;

        [Required]
        public bool Confirmed { get; set; }
    }

    public sealed class NextCentreResponse
    {
        public string? FormCentre { get; set; }
        public string? CentreName { get; set; }
        public int? SuggestedFirstRollNo { get; set; }
    }

    public sealed class MarksUpdateRequest
    {
        [Required]
        public string Paper1 { get; set; } = string.Empty;

        public bool AcceptGrace { get; set; }
    }

    public sealed class MarksUpdateResponse
    {
        public int SrNo { get; set; }
        public string? Marks1 { get; set; }
        public short? TotMarks { get; set; }
        public bool GraceOffered { get; set; }
        public int? GraceAmount { get; set; }
        public string? Message { get; set; }
    }

    public sealed class GenerateResultRequest
    {
        [Required]
        public int RegionNo { get; set; }
    }

    public sealed class CorrectionLookupRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }
    }

    public sealed class CorrectionSaveRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }

        [Required]
        public string Paper1 { get; set; } = string.Empty;
    }

    public sealed class PraveshikaMarksUpdateRequest
    {
        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;
    }

    public sealed class PraveshikaMarksUpdateResponse
    {
        public int SrNo { get; set; }
        public string? Marks1 { get; set; }
        public string? Marks2 { get; set; }
        public short? TotMarks { get; set; }
    }

    public sealed class PraveshikaCorrectionSaveRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }

        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;
    }

    public sealed class SubodhMarksUpdateRequest
    {
        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;
    }

    public sealed class SubodhMarksUpdateResponse
    {
        public int SrNo { get; set; }
        public string? Marks1 { get; set; }
        public string? Marks2 { get; set; }
        public short? TotMarks { get; set; }
    }

    public sealed class SubodhCorrectionSaveRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }

        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;
    }

    public sealed class PrabodhMarksUpdateRequest
    {
        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;

        [Required]
        public string Paper3 { get; set; } = string.Empty;

        [Required]
        public string OralMarks { get; set; } = string.Empty;
    }

    public sealed class PrabodhMarksUpdateResponse
    {
        public int SrNo { get; set; }
        public string? Marks1 { get; set; }
        public string? Marks2 { get; set; }
        public string? Marks3 { get; set; }
        public string? OralMarks { get; set; }
        public short? TotMarks { get; set; }
    }

    public sealed class PrabodhCorrectionSaveRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }

        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;

        [Required]
        public string Paper3 { get; set; } = string.Empty;

        [Required]
        public string OralMarks { get; set; } = string.Empty;
    }

    public sealed class PraveenCandidateWriteRequest
    {
        [Required]
        [MaxLength(60)]
        public string Name { get; set; } = string.Empty;

        [Required]
        public short RollNo { get; set; }

        [Required]
        [MaxLength(50)]
        public string FormCentre { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string ExamCentre { get; set; } = string.Empty;

        public string? UserId { get; set; }
    }

    public sealed class PraveenMarksUpdateRequest
    {
        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;

        [Required]
        public string Paper3 { get; set; } = string.Empty;

        [Required]
        public string Paper4 { get; set; } = string.Empty;

        [Required]
        public string Paper5 { get; set; } = string.Empty;

        [Required]
        public string OralMarks { get; set; } = string.Empty;

        [Required]
        public string RegLang { get; set; } = string.Empty;
    }

    public sealed class PraveenMarksUpdateResponse
    {
        public short RollNo { get; set; }
        public int RegionNo { get; set; }
        public short SessionNo { get; set; }
        public string? Marks1 { get; set; }
        public string? Marks2 { get; set; }
        public string? Marks3 { get; set; }
        public string? Marks4 { get; set; }
        public string? Marks5 { get; set; }
        public string? OralMarks { get; set; }
        public string? RegLang { get; set; }
        public short? TotMarks { get; set; }
    }

    public sealed class PraveenCorrectionSaveRequest
    {
        [Required]
        public int RegionNo { get; set; }

        [Required]
        public short RollNo { get; set; }

        [Required]
        public string Paper1 { get; set; } = string.Empty;

        [Required]
        public string Paper2 { get; set; } = string.Empty;

        [Required]
        public string Paper3 { get; set; } = string.Empty;

        [Required]
        public string Paper4 { get; set; } = string.Empty;

        [Required]
        public string Paper5 { get; set; } = string.Empty;

        [Required]
        public string OralMarks { get; set; } = string.Empty;

        [Required]
        public string RegLang { get; set; } = string.Empty;
    }

    public sealed class PanditCandidateWriteRequest
    {
        [Required]
        public short RollNo { get; set; }

        [Required]
        [MaxLength(60)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [MaxLength(20)]
        public string FormCentre { get; set; } = string.Empty;

        [Required]
        [MaxLength(20)]
        public string ExamCentre { get; set; } = string.Empty;

        [Required]
        [MaxLength(1)]
        public string UndFlag { get; set; } = "N";

        [MaxLength(4)]
        public string? UndClass { get; set; }

        [Required]
        [MaxLength(2)]
        public string KhandAppearing { get; set; } = "I";

        /// <summary>N = NEW (default); O = OLD.</summary>
        [MaxLength(1)]
        public string? FlgPortion { get; set; } = "N";

        [MaxLength(80)]
        public string? Add1 { get; set; }

        [MaxLength(80)]
        public string? Add2 { get; set; }

        [MaxLength(80)]
        public string? Add3 { get; set; }

        public short? RollNo1 { get; set; }
        public short? SessionNo1 { get; set; }
        public string? Marks1 { get; set; }
        public short? RollNo2 { get; set; }
        public short? SessionNo2 { get; set; }
        public string? Marks2 { get; set; }
        public short? RollNo3 { get; set; }
        public short? SessionNo3 { get; set; }
        public string? Marks3 { get; set; }
        public short? RollNo4 { get; set; }
        public short? SessionNo4 { get; set; }
        public string? Marks4 { get; set; }
        public short? RollNo5 { get; set; }
        public short? SessionNo5 { get; set; }
        public string? Marks5 { get; set; }
        public short? RollNo6 { get; set; }
        public short? SessionNo6 { get; set; }
        public string? Marks6 { get; set; }
        public short? RollNo7 { get; set; }
        public short? SessionNo7 { get; set; }
        public string? Marks7 { get; set; }
        public short? RollNo8 { get; set; }
        public short? SessionNo8 { get; set; }
        public string? Marks8 { get; set; }
        public short? OralRollNo { get; set; }
        public short? OralSessionNo { get; set; }
        public string? OralMarks { get; set; }
        public string? OptMarks { get; set; }
        public short? OthKhandRollNo { get; set; }
        public string? BothKhandFlag { get; set; }
        public string? ResDeclFlag { get; set; }
        public string? UserId { get; set; }
    }

    public sealed class PanditMarksUpdateRequest
    {
        public string? Paper1 { get; set; }
        public string? Paper2 { get; set; }
        public string? Paper3 { get; set; }
        public string? Paper4 { get; set; }
        public string? Paper5 { get; set; }
        public string? Paper6 { get; set; }
        public string? Paper7 { get; set; }
        public string? Paper8 { get; set; }
        public string? OralMarks { get; set; }
    }

    public sealed class PanditMarksUpdateResponse
    {
        public short RollNo { get; set; }
        public short SessionNo { get; set; }
        public string? Marks1 { get; set; }
        public string? Marks2 { get; set; }
        public string? Marks3 { get; set; }
        public string? Marks4 { get; set; }
        public string? Marks5 { get; set; }
        public string? Marks6 { get; set; }
        public string? Marks7 { get; set; }
        public string? Marks8 { get; set; }
        public string? OralMarks { get; set; }
        public int? Khand1TotMarks { get; set; }
        public int? Khand2TotMarks { get; set; }
        public short? TotMarks { get; set; }
    }

    public sealed class PanditCorrectionSaveRequest
    {
        [Required]
        public short RollNo { get; set; }

        public string? Paper1 { get; set; }
        public string? Paper2 { get; set; }
        public string? Paper3 { get; set; }
        public string? Paper4 { get; set; }
        public string? Paper5 { get; set; }
        public string? Paper6 { get; set; }
        public string? Paper7 { get; set; }
        public string? Paper8 { get; set; }
        public string? OralMarks { get; set; }
    }

    public sealed class PanditBatchInsertDto
    {
        [Required]
        [MaxLength(20)]
        public string CentreCode { get; set; } = string.Empty;

        [Required]
        public int StartRollNo { get; set; }

        [Required]
        public int EndRollNo { get; set; }

        public string? StartName { get; set; }
        public string? EndName { get; set; }
        public string? UserId { get; set; }
    }
}
