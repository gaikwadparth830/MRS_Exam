# पंडित (Pandit) — वापरकर्ता मार्गदर्शिका

**सॉफ्टवेअर:** MRS Exam  
**परीक्षा:** पंडित  
**भाषा:** मराठी

---

## १. परीक्षेची ओळख

पंडित परीक्षा इतर परीक्षांपेक्षा वेगळी आहे:

- **खंड (Khand) I / II**
- **Undertaking (Y/N)**
- मागील पेपर तपशील (Session / Roll / Marks) — Paper 1–8 व Oral
- **Cross Reference** (खंड जोडी जोडणे)
- खंड / परीक्षा उत्तीर्ण असे वेगळे निकाल प्रकार

---

## २. लॉगिन

1. Sign in  
2. **पंडित / Pandit** कार्ड निवडा  
3. डाव्या मेनूमधून Form Entry उघडा  

---

## ३. सत्र

Select Session मधून योग्य सत्र निवडा. निकालानंतर **Result lock ON**.

---

## ४. Form Entry (पंडित विशेष)

**Candidates → Form Entry**

### ४.१ ओळख व पत्ता

- Roll No (आवश्यक असल्यास)
- Name (मराठी Phonetic)
- Gender
- Address (Add1 / Add2 / Add3)

### ४.२ केंद्रे

- **Form Filled From Centre**
- **Centre Chosen For Exam**

> ड्रॉपडाउनमध्येच केंद्रनाव/पत्ता दिसतो — खाली पुन्हा अॅड्रेस दाखवला जात नाही.

### ४.३ Undertaking व खंड

एकच ओळीत:

| फील्ड | अर्थ |
| --- | --- |
| **Undertaking (Y/N)** | हमीपत्र Y किंवा N |
| **Appearing For Khand** | I किंवा II |

> Und Class व Portion (N/O) स्क्रीनवर दिसत नाहीत; आवश्यक असल्यास सिस्टम/SUPER स्तरावर हाताळले जाते.

### ४.४ Prior paper details (मागील पेपर)

टेबलमध्ये स्तंभ: **Paper 1 … Paper 8** व **Oral**  
ओळी: **Session / Roll / Marks**

- सध्याच्या खंडानुसार सक्रिय स्तंभ भरता येतात
- इतर स्तंभ मंद / बंद दिसू शकतात
- गुण: संख्या किंवा नियमानुसार वैध मूल्य

### ४.५ टूलबार

New, Update, Save, Undo, Delete, Search, ≪ ‹ › ≫

Save वेळी Concession आवश्यक असल्यास प्रणाली ठरवते (UI वर वेगळे Concession चिन्ह दाखवले जात नाही).

### ४.६ Batch Insert (SUPER)

`name = "-"` नोंदी रोल रेंजने.

---

## ५. Cross Reference

**Processing → Cross Reference**

- खंड I व खंड II जोड्या जोडा / तपासा  
- निकालपूर्वी हे पूर्ण करणे महत्वाचे  

---

## ६. Marks Entry

**Processing → Marks Entry**

- खंड / Portion नुसार संबंधित पेपरांचे गुण भरा  
- `0–100` किंवा `A`  

---

## ७. रोल नंबर

**Processing → Roll Numbers**

केंद्र / प्रदेशानुसार पुढचा रोल व यादी.

---

## ८. Generate Result

**Processing → Generate Result**

निकाल प्रकारांमध्ये असू शकते:

- खंड I / II उत्तीर्ण
- परीक्षा उत्तीर्ण (Exam Pass)
- Fail / Absent प्रकार
- ग्रेड व रँक

यशस्वी झाल्यावर लॉक. SUPER: **Reset Result Lock**.

---

## ९. Reports (पंडित)

| अहवाल | उपयोग |
| --- | --- |
| Centre List / Labels | केंद्र |
| Attendance / Name List | हजेरी / नावे |
| Result Sheet | खंड टोटल, ग्रेड, निकाल |
| **Result Details** | Papers 1–8, Oral, फ्लॅग |
| Mark Sheet | Portion फिल्टरसह |
| Certificate | Pass / Khand pass |
| Register | केंद्र मोजणी |
| Ranks | FIRST / SECOND |
| **Students Passing** | Exam / Khand उत्तीर्ण यादी |
| Lost by 2 Marks | जवळचे अनुत्तीर्ण |
| Centre-wise Students | रोल From–To |

---

## १०. कार्यप्रवाह

```
लॉगिन → पंडित → Session
 → Form Entry (Khand + Undertaking + Prior papers)
 → Cross Reference
 → Marks Entry
 → Roll Numbers (गरज असल्यास)
 → Generate Result
 → Result Sheet / Details / Certificate / Passing lists
```

---

## ११. महत्वाच्या सूचना

1. **खंड I / II** बरोबर निवडा — चुकीचा खंड गुण व निकाल बदलतो.  
2. मागील Session / Roll / Marks पूर्ण व अचूक असावेत.  
3. Cross Reference वगळू नका.  
4. लॉकनंतर फॉर्म बदलण्यासाठी SUPER Reset Lock.  
5. CENTRE युजरला फक्त नेमलेली केंद्रे दिसतात.

---

## १२. सामान्य समस्या

| समस्या | उपाय |
| --- | --- |
| Save अयशस्वी | Roll, Name, Centres, UndFlag, Khand तपासा |
| पेपर स्तंभ बंद | सध्याचा खंड सक्रिय पेपर ठरवतो |
| निकाल अडला | Cross Ref / गुण पूर्ण आहेत का पाहा; आधीच generate तर lock |
