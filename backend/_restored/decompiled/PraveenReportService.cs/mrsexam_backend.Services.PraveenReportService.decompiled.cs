using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services;

public sealed class PraveenReportService
{
	private readonly MrsexamContext _db;

	private readonly SessionService _sessions;

	public PraveenReportService(MrsexamContext db, SessionService sessions)
	{
		_db = db;
		_sessions = sessions;
	}

	public async Task<AttendanceReportDto> GetAttendanceAsync(string centreNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string centreCode = centreNo.Trim();
		if (string.IsNullOrWhiteSpace(centreCode))
		{
			throw new InvalidOperationException("Exam centre is required for attendance sheet.");
		}
		Center centre = await _db.Centres.AsNoTracking().FirstOrDefaultAsync((Center c) => c.CentreNo == centreCode, cancellationToken);
		List<short> rolls = await (from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && f.ExamCentre == centreCode
			orderby f.RollNo
			select f.RollNo).ToListAsync(cancellationToken);
		List<AttendancePairDto> pairs = new List<AttendancePairDto>();
		for (int i = 0; i < rolls.Count; i += 2)
		{
			pairs.Add(new AttendancePairDto
			{
				RollNo1 = rolls[i],
				RollNo2 = ((i + 1 < rolls.Count) ? new short?(rolls[i + 1]) : ((short?)null))
			});
		}
		AttendanceReportDto obj = new AttendanceReportDto
		{
			Header = BuildHeader(session, "Attendance Sheet", "उपस\u094dथ\u093fत\u093f पत\u094dर", centreCode, centre?.CentreName, null)
		};
		short? maxRollNo;
		if (rolls.Count <= 0)
		{
			maxRollNo = null;
		}
		else
		{
			maxRollNo = rolls[rolls.Count - 1];
		}
		obj.MaxRollNo = maxRollNo;
		obj.Pairs = pairs;
		return obj;
	}

	public async Task<NameListReportDto> GetNameListAsync(string? centreNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string centreCode = centreNo?.Trim();
		var query = from <>h__TransparentIdentifier0 in Queryable.GroupJoin(from form in _db.FormPraveens.AsNoTracking()
				where form.SessionNo == (short)session.SessionNo
				select form, _db.Centres.AsNoTracking(), (FormPraveen form) => form.ExamCentre, (Center centre) => centre.CentreNo, (FormPraveen form, IEnumerable<Center> centreJoin) => new { form, centreJoin })
			from centre in <>h__TransparentIdentifier0.centreJoin.DefaultIfEmpty()
			select new { <>h__TransparentIdentifier0.form, centre };
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			query = query.Where(x => x.form.ExamCentre == centreCode);
		}
		List<NameListRowDto> rows = await (from x in query
			orderby x.form.ExamCentre, x.form.RollNo
			select new NameListRowDto
			{
				RollNo = x.form.RollNo,
				Name = x.form.Name,
				ExamCentre = x.form.ExamCentre,
				CentreName = ((x.centre != null) ? x.centre.CentreName : null),
				DistrictName = ((x.centre != null) ? x.centre.DistrictName : null)
			}).ToListAsync(cancellationToken);
		string centreName = null;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			centreName = await (from c in _db.Centres.AsNoTracking()
				where c.CentreNo == centreCode
				select c.CentreName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Name List", "न\u093eम\u093eवल\u0940", centreCode, centreName, null);
		header.RowCount = rows.Count;
		return new NameListReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	public async Task<ResultSheetReportDto> GetResultSheetAsync(string mode, string? centreNo, int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string normalizedMode = (string.Equals(mode, "noname", StringComparison.OrdinalIgnoreCase) ? "noname" : "named");
		string centreCode = centreNo?.Trim();
		IQueryable<FormPraveen> query = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo
			select f;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			query = query.Where((FormPraveen f) => f.ExamCentre == centreCode);
		}
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		List<ResultSheetRowDto> rows = await (from f in query
			orderby f.RegionNo, f.ExamCentre, f.RollNo
			select new ResultSheetRowDto
			{
				RollNo = f.RollNo,
				Name = ((normalizedMode == "named") ? f.Name : null),
				ExamCentre = f.ExamCentre,
				Marks1 = f.Marks1,
				Marks2 = f.Marks2,
				Marks3 = f.Marks3,
				Marks4 = f.Marks4,
				Marks5 = f.Marks5,
				OralMarks = f.OralMarks,
				RegLang = f.RegLang,
				TotMarks = f.TotMarks,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank
			}).ToListAsync(cancellationToken);
		await GradeDisplayHelper.ApplyGradeNamesAsync(_db, rows, cancellationToken);
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		string centreName = null;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			centreName = await (from c in _db.Centres.AsNoTracking()
				where c.CentreNo == centreCode
				select c.CentreName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, (normalizedMode == "named") ? "Result Sheet" : "Result Sheet (No Name)", "पर\u0940क\u094dष\u093e - फल", centreCode, centreName, regionName);
		header.ResultDate = session.ResultDate;
		header.RowCount = rows.Count;
		return new ResultSheetReportDto
		{
			Header = header,
			Mode = normalizedMode,
			Rows = rows
		};
	}

	public async Task<MarkSheetReportDto> GetMarkSheetAsync(int? regionNo, int? fromRoll, int? toRoll, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		IQueryable<FormPraveen> query = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && f.Result != null && f.Result.Trim() != string.Empty
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		if (fromRoll.HasValue && fromRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RollNo >= fromRoll);
		}
		if (toRoll.HasValue && toRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RollNo <= toRoll);
		}
		List<MarkSheetRowDto> rows = await (from f in query
			orderby f.RegionNo, f.RollNo
			select new MarkSheetRowDto
			{
				RollNo = f.RollNo,
				Name = f.Name,
				FormCentre = f.FormCentre,
				ExamCentre = f.ExamCentre,
				Marks1 = f.Marks1,
				Marks2 = f.Marks2,
				Marks3 = f.Marks3,
				Marks4 = f.Marks4,
				Marks5 = f.Marks5,
				OralMarks = f.OralMarks,
				RegLang = f.RegLang,
				TotMarks = f.TotMarks,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank,
				RegionNo = f.RegionNo
			}).ToListAsync(cancellationToken);
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Mark Sheet", "ग\u0941णपत\u094dर\u093fक\u093e", null, null, regionName);
		header.ResultDate = session.ResultDate;
		header.RowCount = rows.Count;
		return new MarkSheetReportDto
		{
			Header = header,
			Variant = "new",
			Rows = rows
		};
	}

	public async Task<RanksReportDto> GetRanksAsync(CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		Dictionary<int, string> regionNames = await (from r in _db.Regions.AsNoTracking()
			select new { r.RegionNo, r.RegionName }).ToDictionaryAsync(r => r.RegionNo, r => r.RegionName, cancellationToken);
		List<RankRowDto> rows = await (from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && f.SpecialRank != null && f.SpecialRank != string.Empty && f.Result != null && f.Result.ToUpper() == "PASS"
			orderby f.SpecialRank, f.TotMarks descending
			select new RankRowDto
			{
				RollNo = f.RollNo,
				Name = f.Name,
				TotMarks = f.TotMarks,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank,
				RegionNo = f.RegionNo,
				FormCentre = f.FormCentre,
				ExamCentre = f.ExamCentre
			}).ToListAsync(cancellationToken);
		string name = default(string);
		foreach (RankRowDto row in rows)
		{
			int? regionNo = row.RegionNo;
			int num;
			if (regionNo.HasValue)
			{
				int rn = regionNo.GetValueOrDefault();
				num = (regionNames.TryGetValue(rn, out name) ? 1 : 0);
			}
			else
			{
				num = 0;
			}
			if (num != 0)
			{
				row.RegionName = name;
			}
			name = null;
		}
		ReportHeaderDto header = BuildHeader(session, "Ranks", "क\u094dरम\u093e\u0902क", null, null, null);
		header.RowCount = rows.Count;
		return new RanksReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	public async Task<LostByTwoReportDto> GetLostByTwoMarksAsync(int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		Exam exam = await _db.Exams.AsNoTracking().FirstOrDefaultAsync((Exam e) => e.ExamNo == 6, cancellationToken);
		List<Paper> papers = await (from p in _db.Papers.AsNoTracking()
			where p.ExamNo == 6
			orderby p.PaperNo
			select p).ToListAsync(cancellationToken);
		int class3 = (exam?.Class3Marks).GetValueOrDefault();
		int minTotal = (exam?.MinTotalKhand1).GetValueOrDefault(class3);
		IQueryable<FormPraveen> query = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && f.Result != null && f.Result.ToUpper() == "FAIL" && f.TotMarks != (short?)null
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		List<FormPraveen> forms = await query.ToListAsync(cancellationToken);
		Dictionary<int, int> paperMins = (from p in papers
			select new
			{
				PaperNo = p.PaperNo,
				Min = (p.MinMarks ?? p.PassingMarks.GetValueOrDefault())
			} into p
			where p.Min > 0
			select p).ToDictionary(p => p.PaperNo, p => p.Min);
		List<LostByTwoRowDto> rows = (from LostByTwoRowDto r in from r in forms.Select(delegate(FormPraveen f)
				{
					List<string> list = new List<string>();
					short valueOrDefault = f.TotMarks.GetValueOrDefault();
					int num = ((minTotal > 0) ? minTotal : class3);
					if (num > 0 && valueOrDefault >= num - 2 && valueOrDefault < num)
					{
						list.Add($"Tot {valueOrDefault} within 2 of min total {num}");
					}
					TryNearMissPaper(f.Marks1, 1, paperMins.GetValueOrDefault(1), list);
					TryNearMissPaper(f.Marks2, 2, paperMins.GetValueOrDefault(2), list);
					TryNearMissPaper(f.Marks3, 3, paperMins.GetValueOrDefault(3), list);
					TryNearMissPaper(f.Marks4, 4, paperMins.GetValueOrDefault(4), list);
					TryNearMissPaper(f.Marks5, 5, paperMins.GetValueOrDefault(5), list);
					return (list.Count == 0) ? null : new LostByTwoRowDto
					{
						RollNo = f.RollNo,
						Name = f.Name,
						FormCentre = f.FormCentre,
						ExamCentre = f.ExamCentre,
						Marks1 = f.Marks1,
						Marks2 = f.Marks2,
						Marks3 = f.Marks3,
						Marks4 = f.Marks4,
						Marks5 = f.Marks5,
						OralMarks = f.OralMarks,
						TotMarks = f.TotMarks,
						Grade = f.Grade,
						Result = f.Result,
						NearMissReason = string.Join("; ", list)
					};
				})
				where r != null
				select r
			orderby r.RollNo
			select r).ToList();
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Lost by 2 Marks", "द\u094bन ग\u0941ण\u093e\u0902न\u0940 कम\u0940", null, null, regionName);
		header.RowCount = rows.Count;
		return new LostByTwoReportDto
		{
			Header = header,
			Class3Marks = ((class3 > 0) ? new int?(class3) : ((int?)null)),
			MinTotalKhand1 = ((minTotal > 0) ? new int?(minTotal) : ((int?)null)),
			Rows = rows
		};
	}

	public async Task<CertificateReportDto> GetCertificatesAsync(int? regionNo, int? fromRoll, int? toRoll, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		bool flag;
		if (regionNo.HasValue)
		{
			int valueOrDefault = regionNo.GetValueOrDefault();
			if (valueOrDefault > 0)
			{
				flag = false;
				goto IL_0124;
			}
		}
		flag = true;
		goto IL_0124;
		IL_0124:
		if (flag)
		{
			throw new InvalidOperationException("Region is required for certificates.");
		}
		IQueryable<FormPraveen> query = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && (int?)f.RegionNo == regionNo && f.Result != null && f.Result.ToUpper() == "PASS"
			select f;
		if (fromRoll.HasValue && fromRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RollNo >= fromRoll);
		}
		if (toRoll.HasValue && toRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RollNo <= toRoll);
		}
		Region region = await _db.Regions.AsNoTracking().FirstOrDefaultAsync((Region r) => (int?)r.RegionNo == regionNo, cancellationToken);
		List<CertificateRowDto> rows = await (from f in query
			orderby f.RollNo
			select new CertificateRowDto
			{
				RollNo = f.RollNo,
				Name = f.Name,
				Gender = null,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank,
				ExamCentre = f.ExamCentre,
				RegionName = ((region != null) ? region.RegionName : null)
			}).ToListAsync(cancellationToken);
		ReportHeaderDto header = BuildHeader(session, "Certificates", "प\u094dरम\u093eणपत\u094dर", null, null, region?.RegionName);
		header.RowCount = rows.Count;
		return new CertificateReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	public async Task<RegisterReportDto> GetRegisterAsync(int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		foreach (FormPraveen row in await _db.FormPraveens.Where((FormPraveen f) => f.SessionNo == (short)session.SessionNo && f.Result != null && f.Result.Trim() == string.Empty).ToListAsync(cancellationToken))
		{
			row.Result = null;
		}
		await AssignDummyCentreCodesAsync(session.SessionNo, regionNo, cancellationToken);
		await _db.SaveChangesAsync(cancellationToken);
		IQueryable<FormPraveen> formsQuery = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			formsQuery = formsQuery.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		List<FormPraveen> forms = await formsQuery.ToListAsync(cancellationToken);
		int total = forms.Count;
		int passCount = forms.Count((FormPraveen f) => string.Equals(f.Result?.Trim(), "PASS", StringComparison.OrdinalIgnoreCase));
		int failCount = forms.Count((FormPraveen f) => string.Equals(f.Result?.Trim(), "FAIL", StringComparison.OrdinalIgnoreCase) && string.Equals(f.Grade?.Trim(), "X", StringComparison.OrdinalIgnoreCase));
		int absentCount = forms.Count((FormPraveen f) => string.Equals(f.Grade?.Trim(), "A", StringComparison.OrdinalIgnoreCase));
		int stoppedCount = forms.Count((FormPraveen f) => string.IsNullOrWhiteSpace(f.Result));
		string passPercent = ((total == 0) ? "0.00" : ((double)passCount * 100.0 / (double)total).ToString("0.00"));
		Dictionary<string, string> centreNames = await (from c in _db.Centres.AsNoTracking()
			select new { c.CentreNo, c.CentreName }).ToDictionaryAsync(c => c.CentreNo, c => c.CentreName, cancellationToken);
		Dictionary<int, string> regionNames = await (from r in _db.Regions.AsNoTracking()
			select new { r.RegionNo, r.RegionName }).ToDictionaryAsync(r => r.RegionNo, r => r.RegionName, cancellationToken);
		List<RegisterRowDto> grouped = (from f in forms
			group f by new { f.DummyCentreCode, f.ExamCentre, f.RegionNo } into g
			orderby g.Key.RegionNo, g.Key.DummyCentreCode, g.Key.ExamCentre
			select g).Select(g =>
		{
			string key = g.Key.ExamCentre ?? string.Empty;
			centreNames.TryGetValue(key, out var value);
			string value2 = null;
			regionNames.TryGetValue(g.Key.RegionNo, out value2);
			return new RegisterRowDto
			{
				DummyCentreCode = g.Key.DummyCentreCode,
				ExamCentre = g.Key.ExamCentre,
				CentreName = value,
				RegionNo = g.Key.RegionNo,
				RegionName = value2,
				CandidateCount = g.Count(),
				PassCount = g.Count((FormPraveen f) => string.Equals(f.Result?.Trim(), "PASS", StringComparison.OrdinalIgnoreCase)),
				FailCount = g.Count((FormPraveen f) => string.Equals(f.Result?.Trim(), "FAIL", StringComparison.OrdinalIgnoreCase) && string.Equals(f.Grade?.Trim(), "X", StringComparison.OrdinalIgnoreCase)),
				AbsentCount = g.Count((FormPraveen f) => string.Equals(f.Grade?.Trim(), "A", StringComparison.OrdinalIgnoreCase))
			};
		}).ToList();
		string filterRegionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionNames.TryGetValue(regionNo.Value, out filterRegionName);
		}
		ReportHeaderDto header = BuildHeader(session, (regionNo.HasValue && regionNo.GetValueOrDefault() > 0) ? "Region-wise Register" : "Register", "न\u094b\u0902दवह\u0940", null, null, filterRegionName);
		header.RowCount = grouped.Count;
		return new RegisterReportDto
		{
			Header = header,
			TotalCandidates = total,
			PassCount = passCount,
			FailCount = failCount,
			AbsentCount = absentCount,
			StoppedCount = stoppedCount,
			PassPercent = passPercent,
			Rows = grouped
		};
	}

	private async Task AssignDummyCentreCodesAsync(int sessionNo, int? regionNo, CancellationToken cancellationToken)
	{
		IQueryable<FormPraveen> query = _db.FormPraveens.Where((FormPraveen f) => f.SessionNo == (short)sessionNo);
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		List<FormPraveen> rows = await (from f in query
			orderby f.RegionNo, f.RollNo, f.ExamCentre
			select f).ToListAsync(cancellationToken);
		foreach (FormPraveen row in rows)
		{
			row.DummyCentreCode = null;
		}
		foreach (IGrouping<int, FormPraveen> regionGroup in from r in rows
			group r by r.RegionNo)
		{
			int code = 0;
			string previousCentre = null;
			foreach (FormPraveen row2 in from r in regionGroup
				orderby r.RollNo, r.ExamCentre
				select r)
			{
				string centre = row2.ExamCentre?.Trim() ?? string.Empty;
				if (!string.Equals(centre, previousCentre, StringComparison.OrdinalIgnoreCase))
				{
					code++;
					previousCentre = centre;
				}
				row2.DummyCentreCode = code;
			}
		}
	}

	private static void TryNearMissPaper(string? marksText, int paperNo, int minMarks, List<string> reasons)
	{
		if (minMarks > 0 && TryParseMarks(marksText, out var marks) && marks >= minMarks - 2 && marks < minMarks)
		{
			reasons.Add($"Paper {paperNo}: {marks} in [{minMarks - 2}, {minMarks})");
		}
	}

	private static bool TryParseMarks(string? text, out int marks)
	{
		marks = 0;
		if (string.IsNullOrWhiteSpace(text))
		{
			return false;
		}
		string text2 = text.Trim();
		if (text2.Equals("A", StringComparison.OrdinalIgnoreCase) || text2.Equals("AB", StringComparison.OrdinalIgnoreCase) || text2 == "-" || text2 == "*")
		{
			return false;
		}
		return int.TryParse(text2, out marks);
	}

	public async Task<CentreWiseStudentsReportDto> GetCentreWiseStudentsAsync(int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		IQueryable<FormPraveen> query = from f in _db.FormPraveens.AsNoTracking()
			where f.SessionNo == (short)session.SessionNo && f.ExamCentre != null && f.ExamCentre.Trim() != string.Empty
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormPraveen f) => (int?)f.RegionNo == regionNo);
		}
		var forms = await query.Select((FormPraveen f) => new { f.ExamCentre, f.RollNo }).ToListAsync(cancellationToken);
		List<string> centreNos = forms.Select(f => f.ExamCentre.Trim()).Distinct<string>(StringComparer.OrdinalIgnoreCase).ToList();
		List<CentreWiseStudentsRowDto> rows = CentreWiseStudentsBuilder.BuildRows(centreNames: await (from c in _db.Centres.AsNoTracking()
			where centreNos.Contains(c.CentreNo)
			select new { c.CentreNo, c.CentreName }).ToDictionaryAsync(c => c.CentreNo, c => c.CentreName, StringComparer.OrdinalIgnoreCase, cancellationToken), forms: forms.Select(f => ((string, int))(f.ExamCentre.Trim(), f.RollNo)));
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Centre-wise Students Appearing", "क\u0947\u0902द\u094dर\u093eन\u0941स\u093eर व\u093fद\u094dय\u093eर\u094dथ\u0940 स\u0902ख\u094dय\u093e", null, null, regionName);
		header.RowCount = rows.Count;
		return new CentreWiseStudentsReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	private async Task<Session> RequireDefaultSessionAsync(CancellationToken cancellationToken)
	{
		Session session = await _sessions.GetDefaultSessionAsync(cancellationToken);
		if (session == null)
		{
			throw new InvalidOperationException("Session not selected.");
		}
		return session;
	}

	private static ReportHeaderDto BuildHeader(Session session, string title, string? titleMr, string? centreNo, string? centreName, string? regionName)
	{
		string text = session.SessionNo.ToString();
		return new ReportHeaderDto
		{
			SessionNo = session.SessionNo,
			Month = DvTtAakashConverter.NormalizeMonth(session.Month),
			Year = ((text.Length >= 4) ? text.Substring(0, 4) : text),
			Title = title,
			TitleMr = titleMr,
			ExamName = "Praveen",
			CentreNo = centreNo,
			CentreName = centreName,
			RegionName = regionName,
			ResultDate = session.ResultDate
		};
	}
}
