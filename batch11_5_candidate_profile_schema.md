# ExamProfile — Batch 11.5 Candidate Master Profile Schema

## 1. Backward-Compatible Migration
- **Migration:** `prisma/migrations/20261203153000_batch11_5_candidate_master_profile/migration.sql`
- **Backup Taken Before Migration:** `examprofile_pre_batch11_5.sql` (`2,960,704` bytes)
- **Preservation:** All existing `User`, `UserProfile`, and `UserEducation` records preserved without destructive resets.

## 2. Normalized & Extended Models (`prisma/schema.prisma`)
- **`UserProfile` (extended scalar & JSON fields)**:
  - Section 1 (Identity & Contact): `fatherName`, `motherName`, `mobileNumber`, `alternatePhone`, `communicationDistrict`, `communicationPinCode`, `permanentState`, `permanentDistrict`, `permanentPinCode`, `maritalStatus`, `domicileCertificateAvailable`, `domicileIssueYear`.
  - Section 2 (Reservation & Quotas): `subCategory`, `isEws`, `ewsCertificateValidYear`, `obcNonCreamyLayer`, `casteCertificateState`, `casteCertificateIssueYear`, `minorityStatus`, `pwbdType`, `pwbdPercentage`, `pwbdScribeRequired`, `isExServiceman`, `isCentralGovtEmployee`, `isStateGovtEmployee`, `govtEmployeeYears`, `isWidowDivorcedWoman`, `isSportsQuota`, `sportsQuotaLevel`.
  - Section 4 Summary: `typingEnglishWpm`, `typingHindiWpm`, `shorthandSpeedWpm`, `hasCccCertificate`, `qualifiedExams`.
  - Section 5 Summary: `totalExperienceMonths`.
  - Section 9 (Preferences): `preferredPosts`, `preferredDepartments`, `targetExamYear`, `minPayLevel`, `willingToRelocate`.
  - Section 10 & Completeness: `documentReadiness` (Json), `sectionCompleteness` (Json).
- **`UserEducation`** (extended): `stream`, `boardOrUniversity`, `modeOfStudy`, `status`, `passingYear`, `cgpa`, `subjects`, `isHighest`, nullable `completionDate`.
- **`UserQualification`**: `type`, `title`, `issuingBody`, `streamOrTrade`, `status`, `completionDate`, `scoreOrGrade`, `validityDate`, `typingLanguage`, `typingSpeedWpm`, `computerProficiency`.
- **`UserWorkExperience`**: `organizationName`, `sector`, `designation`, `startDate`, `endDate`, `isCurrent`, `totalMonths`, `payLevelOrGrade`, `isRelevantGovtService`, `description`.
- **`UserPhysicalProfile`** (`1:1` with `UserProfile`): `heightCm`, `weightKg`, `chestUnexpandedCm`, `chestExpandedCm`, `visionLeft`, `visionRight`, `colorVisionNormal`, `flatFootOrKnockKneeIssue`, `medicalFitnessDeclaration`.
- **`UserDefenceProfile`** (`1:1` with `UserProfile`): `serviceBranch`, `rankAtDischarge`, `serviceYears`, `dischargeDate`, `hasNccCertificate`, `nccCertificateGrade`, `hasNssCertificate`.
- **`UserLanguageSkill`**: `language`, `canRead`, `canWrite`, `canSpeak`, `studiedUpToClass`, `isMotherTongue`.

## 3. Completeness Engine (`src/lib/profileCompleteness.ts`)
- Computes per-section status (`COMPLETED | INCOMPLETE | NOT_APPLICABLE | NOT_PROVIDED | AWAITING_VERIFICATION`) and overall percentage across applicable sections without penalizing non-applicable conditional sections (`defence`, `physical`, `experience`).
