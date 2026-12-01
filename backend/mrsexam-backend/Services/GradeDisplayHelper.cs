using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// Maps form GRADE (grade no) to GRADE.GRADE_NAME for display on result sheets.
    /// </summary>
    public static class GradeDisplayHelper
    {
        public static async Task ApplyGradeNamesAsync(
            MrsexamContext db,
            IList<ResultSheetRowDto> rows,
            CancellationToken cancellationToken)
        {
            if (rows.Count == 0)
                return;

            var grades = await db.Grades.AsNoTracking()
                .Select(g => new { g.GradeNo, g.GradeName })
                .ToListAsync(cancellationToken);

            var lookup = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            foreach (var grade in grades)
            {
                var key = grade.GradeNo?.Trim();
                var name = grade.GradeName?.Trim();
                if (string.IsNullOrEmpty(key) || string.IsNullOrEmpty(name))
                    continue;
                lookup[key] = name;
            }

            if (lookup.Count == 0)
                return;

            foreach (var row in rows)
            {
                var key = row.Grade?.Trim();
                if (string.IsNullOrEmpty(key))
                    continue;
                if (lookup.TryGetValue(key, out var name))
                    row.Grade = name;
            }
        }
    }
}
