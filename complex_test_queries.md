# Top 10 Complex Test Queries for Cohort Builder

Based on analysis of the patient and sample database tables, here are 10 increasingly complex natural language queries to test the system:

## 1. Multi-Demographic with Age Range
**Query:** `Show female patients with non-hispanic ethnicity and black race aged between 35 and 65`

**Expected Filters:**
- gender = Female
- self_reported_ethnicity = NON-HISPANIC
- self_reported_race = Black
- age_at_diagnosis >= 35
- age_at_diagnosis <= 65

---

## 2. Disease + Demographics + Specimen
**Query:** `Find black females who are not hispanic with AML, bone marrow aspirate specimen at initial diagnosis above age 42`

**Expected Filters:**
- gender = Female
- self_reported_race = Black
- self_reported_ethnicity = NON-HISPANIC
- cohort/dx_at_inclusion CONTAINS "AML" OR "ACUTE MYELOID LEUKAEMIA"
- specimen_type = Bone Marrow Aspirate
- disease_stage_at_specimen_collection = Initial Diagnosis
- age_at_diagnosis > 42

---

## 3. Specific Diagnosis + Risk Category + Demographics
**Query:** `Asian male patients with AML with mutated NPM1, intermediate ELN2017 risk criteria, aged 50-70 with peripheral blood specimen`

**Expected Filters:**
- gender = Male
- self_reported_race = Asian
- specific_dx_at_inclusion = AML with mutated NPM1
- eln2017_criteria = Intermediate
- age_at_diagnosis >= 50
- age_at_diagnosis <= 70
- specimen_type = Peripheral Blood

---

## 4. Treatment History + Disease Stage + Prior Malignancy
**Query:** `White females with relapse stage AML, prior breast cancer history, post-chemotherapy residual disease, age above 55`

**Expected Filters:**
- gender = Female
- self_reported_race = White
- dx_at_inclusion CONTAINS "AML"
- disease_stage_at_specimen_collection = Relapse
- prior_malignancy CONTAINS "Breast Cancer"
- specimen_groups CONTAINS "Post-Chemotherapy"
- specimen_groups CONTAINS "Residual Disease"
- age_at_diagnosis > 55

---

## 5. Rare Disease Types + Multiple Specimen Conditions
**Query:** `Patients with acute promyelocytic leukaemia with t(15;17), bone marrow aspirate at initial diagnosis, non-hispanic ethnicity, favorable ELN2017 criteria, under age 40`

**Expected Filters:**
- specific_dx_at_inclusion CONTAINS "Acute promyelocytic leukaemia with t(15;17)"
- specimen_type = Bone Marrow Aspirate
- disease_stage_at_specimen_collection = Initial Diagnosis
- self_reported_ethnicity = NON-HISPANIC
- eln2017_criteria = Favorable
- age_at_diagnosis < 40

---

## 6. Complex Treatment Pathway + Demographics
**Query:** `Black or Asian males with AML, post-transplant residual disease, leukapheresis specimen, adverse risk category, hispanic ethnicity, aged between 25 and 50`

**Expected Filters:**
- gender = Male
- self_reported_race IN (Black, Asian) [OR logic for race]
- dx_at_inclusion CONTAINS "AML"
- specimen_groups CONTAINS "Post-Transplant"
- specimen_groups CONTAINS "Residual Disease"
- specimen_type = Leukapheresis
- eln2017_criteria = Adverse
- self_reported_ethnicity = HISPANIC
- age_at_diagnosis >= 25
- age_at_diagnosis <= 50

---

## 7. Therapy-Related + Multiple Prior Conditions
**Query:** `Female patients with therapy-related myeloid neoplasms, prior prostate or lung cancer, white race, bone marrow aspirate, relapse stage post-chemotherapy, age over 60`

**Expected Filters:**
- gender = Female
- specific_dx_at_inclusion = Therapy-related myeloid neoplasms
- prior_malignancy CONTAINS "Prostate Cancer" OR "Lung Cancer"
- self_reported_race = White
- specimen_type = Bone Marrow Aspirate
- disease_stage_at_specimen_collection = Relapse
- specimen_groups CONTAINS "Post-Chemotherapy"
- age_at_diagnosis > 60

---

## 8. Myelodysplastic Syndromes + Cohort Waves
**Query:** `Non-hispanic Asian patients from Waves3+4 cohort with myelodysplastic syndromes, refractory anaemia with excess blasts, initial diagnosis peripheral blood specimen, intermediate or adverse risk, age 45-75`

**Expected Filters:**
- self_reported_ethnicity = NON-HISPANIC
- self_reported_race = Asian
- cohort = Waves3+4
- dx_at_inclusion = MYELODYSPLASTIC SYNDROMES
- specific_dx_at_inclusion CONTAINS "Refractory anaemia with excess blasts"
- disease_stage_at_specimen_collection = Initial Diagnosis
- specimen_type = Peripheral Blood
- eln2017_criteria IN (Intermediate, IntermediateOrAdverse, Adverse)
- age_at_diagnosis >= 45
- age_at_diagnosis <= 75

---

## 9. Rare Lineage + Multiple Treatment Points
**Query:** `Mixed phenotype acute leukaemia T/myeloid patients, black race not hispanic, bone marrow aspirate, post-transplant post-DLI residual disease, male gender, Waves1+2 cohort, age between 18 and 45`

**Expected Filters:**
- specific_dx_at_inclusion CONTAINS "Mixed phenotype acute leukaemia, T/myeloid"
- self_reported_race = Black
- self_reported_ethnicity = NON-HISPANIC
- specimen_type = Bone Marrow Aspirate
- specimen_groups CONTAINS "Post-Transplant"
- specimen_groups CONTAINS "Post-DLI"
- specimen_groups CONTAINS "Residual Disease"
- gender = Male
- cohort = Waves1+2
- age_at_diagnosis >= 18
- age_at_diagnosis <= 45

---

## 10. Maximum Complexity - All Available Dimensions
**Query:** `White non-hispanic female patients from Both cohorts with AML with inv(16) CBFB-MYH11, prior melanoma or skin cancer, favorable or intermediate ELN2017 risk, bone marrow aspirate at initial acute leukemia diagnosis, RNAseq availability, exome sequencing available, age exactly 52, specimen acquired at diagnosis timepoint 0`

**Expected Filters:**
- self_reported_race = White
- self_reported_ethnicity = NON-HISPANIC
- gender = Female
- cohort = Both
- specific_dx_at_inclusion CONTAINS "AML with inv(16)" OR "CBFB-MYH11"
- prior_malignancy CONTAINS "Melanoma" OR "Skin cancer"
- eln2017_criteria IN (Favorable, FavorableOrIntermediate, Intermediate)
- specimen_type = Bone Marrow Aspirate
- specimen_groups = Initial Acute Leukemia Diagnosis
- rnaseq_availability = y
- exomeseq_available = y
- age_at_diagnosis = 52
- timepoint = 0

---

## Summary Statistics

**Database Coverage:**
- Patient table columns: 9 total (patient_id, centre_id, cohort, gender, self_reported_race, self_reported_ethnicity, age_at_diagnosis, prior_malignancy, publication)
- Sample table columns: 19 total (specimen types, disease stages, diagnosis codes, sequencing availability, etc.)
- Age range: 0-100+ years
- Cohorts: Waves1+2, Waves3+4, Both
- Races: White, Black, Asian, PacificIslander, Multiracial, AmericanIndian, Unknown, Declined
- Ethnicities: NON-HISPANIC, HISPANIC, UNKNOWN, DECLINED
- Specimen types: Bone Marrow Aspirate, Peripheral Blood, Leukapheresis
- Disease stages: Initial Diagnosis, Relapse, Residual, Remission, Unknown
- ELN2017 risk: Favorable, Intermediate, Adverse (and combinations)

**Query Complexity Progression:**
1. Basic demographics (3-5 filters)
2. Demographics + disease + specimen (6-7 filters)
3. Specific diagnosis + risk + demographics (6-7 filters)
4. Treatment history + multiple conditions (7-8 filters)
5. Rare disease + multiple specimen conditions (6-7 filters)
6. Complex treatment with OR logic (8-10 filters)
7. Therapy-related with prior conditions (7-8 filters)
8. MDS with cohort waves (8-9 filters)
9. Rare lineage + multiple treatments (9-10 filters)
10. Maximum complexity - all dimensions (12+ filters)
