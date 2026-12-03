export type RecruitmentCategory =
  | "SSC"
  | "UPSC"
  | "RAILWAY"
  | "BANKING"
  | "BPSC"
  | "BIHAR_STATE"
  | "OTHER_STATE_PSC"
  | "DEFENCE"
  | "TEACHING"
  | "PSU";

export type RecruitmentStatus =
  | "UPCOMING"
  | "ACTIVE"
  | "CLOSED"
  | "RESULT_ANNOUNCED"
  | "ARCHIVED";

export type VerificationStatus =
  | "VERIFIED"
  | "UNVERIFIED"
  | "ILLUSTRATIVE_DEMO";

export type SocialCategory = "UR" | "OBC" | "EWS" | "SC" | "ST";

export type EducationLevel =
  | "TENTH"
  | "TWELFTH"
  | "DIPLOMA"
  | "GRADUATE"
  | "POST_GRADUATE"
  | "PHD";

export type ApplicationStatus =
  | "INTERESTED"
  | "NOT_APPLIED"
  | "APPLIED"
  | "ADMIT_CARD_RELEASED"
  | "EXAMINATION_SCHEDULED"
  | "APPEARED"
  | "RESULT_AWAITED"
  | "SELECTED"
  | "REJECTED";

export type EligibilityOutcome =
  | "ELIGIBLE"
  | "INELIGIBLE"
  | "POTENTIALLY_ELIGIBLE"
  | "INSUFFICIENT_INFORMATION";

export type EligibilityClassification =
  | "ELIGIBLE"
  | "NOT_ELIGIBLE"
  | "CONDITIONALLY_ELIGIBLE"
  | "INSUFFICIENT_INFORMATION"
  | "PENDING_VERIFICATION";

export interface Organization {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  type: "Central Commission" | "State PSC" | "Railway Board" | "Banking Body" | "State Board" | "Defence" | "PSU";
  website: string;
  portalUrl?: string;
  headquarters?: string;
  contactInfo?: string;
  logoUrl?: string;
  isActive?: boolean;
  verificationStatus?: VerificationStatus;
  sourceMetadata?: string;
  state?: string;
  description: string;
}

export interface Examination {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: RecruitmentCategory;
  organizationId: string;
  conductingAuthority?: string;
  examUrl?: string;
  languageAvailability?: string;
  isActive?: boolean;
  description: string;
  frequency: string;
}

export type RecruitmentNotificationType =
  | "ORIGINAL"
  | "CORRIGENDUM"
  | "VACANCY_REVISION"
  | "EXTENSION"
  | "EXAM_SCHEDULE"
  | "ADMIT_CARD"
  | "ANSWER_KEY"
  | "RESULT"
  | "OTHER";

export interface RecruitmentNotificationItem {
  id: string;
  title: string;
  notificationNumber: string;
  notificationType: RecruitmentNotificationType;
  publicationDate: string;
  pdfUrl: string;
  sourceName: string;
  verificationStatus: VerificationStatus;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
  timestamp: string;
}

export interface RecruitmentVacancy {
  id: string;
  postName: string;
  department: string;
  payLevel: string;
  ur: number;
  obc: number;
  sc: number;
  st: number;
  ews: number;
  pwbd: number;
  total: number;
}

export interface EligibilityRule {
  id: string;
  version: string;
  postName?: string;
  minAge: number;
  maxAge: number;
  ageReferenceDate: string; // ISO date YYYY-MM-DD
  relaxationObc: number;
  relaxationScSt: number;
  relaxationPwbd: number;
  requiredEducation: EducationLevel;
  qualificationDeadline: string; // ISO date YYYY-MM-DD
  nationalityRequired: string;
  domicileState?: string;
  genderRequired?: "Male" | "Female" | "Any";
  physicalStandards?: string;
  customConditions: string[];
  sourceReference: string;
}

export interface RecruitmentStage {
  id: string;
  order: number;
  name: string;
  mode: string;
  duration: string;
  totalMarks: number;
  negativeMark?: string;
  description: string;
}

export interface RecruitmentDate {
  id: string;
  label: string;
  eventType:
    | "NOTIFICATION"
    | "APPLICATION_START"
    | "APPLICATION_END"
    | "FEE_DEADLINE"
    | "CORRECTION"
    | "ADMIT_CARD"
    | "EXAM"
    | "RESULT";
  date: string; // ISO date YYYY-MM-DD
  isTentative: boolean;
}

export interface RecruitmentCutoff {
  id: string;
  year: number;
  stage: string;
  postName?: string;
  category: SocialCategory;
  marks: number;
  maxMarks: number;
  isDemoData: boolean;
}

export interface OfficialSource {
  id: string;
  title: string;
  sourceType: "Notification PDF" | "Syllabus" | "Previous Paper" | "Answer Key" | "Result" | "Cutoff PDF" | "Portal";
  url: string;
  publicationDate: string;
  lastVerifiedDate: string;
  status: VerificationStatus;
}

export interface Recruitment {
  id: string;
  slug: string;
  title: string;
  year: number;
  advtNumber: string;
  examinationId: string;
  organizationId: string;
  category: RecruitmentCategory;
  department: string;
  state: string;
  status: RecruitmentStatus;
  totalVacancies: number;
  payLevel: string;
  basicPay: number;
  estimatedGross: number;
  estimatedInHand: number;
  applicationFeeGen: number;
  applicationFeeRes: number;
  notificationDate: string;
  applicationStart: string;
  applicationEnd: string;
  examDateText: string;
  summary: string;
  isDemoData: boolean;
  verificationStatus: VerificationStatus;
  vacancies: RecruitmentVacancy[];
  eligibilityRules: EligibilityRule[];
  stages: RecruitmentStage[];
  dates: RecruitmentDate[];
  cutoffs: RecruitmentCutoff[];
  sources: OfficialSource[];
  notifications?: RecruitmentNotificationItem[];
  additionalInfo?: string;
}

export type DocumentReadinessStatus = "AVAILABLE" | "MISSING" | "EXPIRED" | "NOT_APPLICABLE";

export interface UserEducationRecord {
  id?: string;
  level: EducationLevel;
  degreeName: string;
  stream?: string | null;
  institution: string;
  boardOrUniversity?: string | null;
  modeOfStudy?: string | null;
  status: string; // COMPLETED | PURSUING | RESULT_AWAITED
  passingYear?: number | null;
  completionDate?: string | null;
  percentage?: number | null;
  cgpa?: number | null;
  subjects?: string[];
  isHighest?: boolean;
}

export interface UserQualificationRecord {
  id?: string;
  type: string; // DEGREE | DIPLOMA | ITI | CERTIFICATION | EXAM_QUALIFIED | SKILL
  title: string;
  issuingBody?: string | null;
  streamOrTrade?: string | null;
  status: string;
  completionDate?: string | null;
  scoreOrGrade?: string | null;
  validityDate?: string | null;
  typingLanguage?: string | null;
  typingSpeedWpm?: number | null;
  computerProficiency?: string | null;
}

export interface UserWorkExperienceRecord {
  id?: string;
  organizationName: string;
  sector: string; // CENTRAL_GOVT | STATE_GOVT | PSU | PRIVATE | SELF_EMPLOYED | TEACHING | RESEARCH | DEFENCE
  designation: string;
  startDate: string;
  endDate?: string | null;
  isCurrent: boolean;
  totalMonths: number;
  payLevelOrGrade?: string | null;
  isRelevantGovtService: boolean;
  description?: string | null;
}

export interface UserPhysicalProfileRecord {
  heightCm?: number | null;
  weightKg?: number | null;
  chestUnexpandedCm?: number | null;
  chestExpandedCm?: number | null;
  visionLeft?: string | null;
  visionRight?: string | null;
  colorVisionNormal?: boolean | null;
  flatFootOrKnockKneeIssue?: boolean;
  medicalFitnessDeclaration?: boolean;
}

export interface UserDefenceProfileRecord {
  serviceBranch?: string | null;
  rankAtDischarge?: string | null;
  serviceYears?: number | null;
  dischargeDate?: string | null;
  hasNccCertificate?: boolean;
  nccCertificateGrade?: string | null;
  hasNssCertificate?: boolean;
}

export interface UserLanguageSkillRecord {
  id?: string;
  language: string;
  canRead: boolean;
  canWrite: boolean;
  canSpeak: boolean;
  studiedUpToClass?: string | null;
  isMotherTongue?: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  displayName?: string | null;
  email: string;
  dateOfBirth: string; // YYYY-MM-DD or ""
  category: SocialCategory;
  gender: "Male" | "Female" | "Other" | "";
  state?: string | null;
  domicileState: string;
  nationality: string;
  highestQualification: EducationLevel;
  degree?: string | null;
  specialization?: string | null;
  university?: string | null;
  educationStatus?: string | null;
  passingYear?: number | null;
  qualificationCompletionDate: string; // YYYY-MM-DD or ""
  additionalQualifications: string[];
  preferredExams: RecruitmentCategory[];
  preferredStates: string[];
  preferredLanguage?: string;
  timezone?: string;
  completionPercentage?: number;
  isPwbd: boolean;
  // Section 1: Identity & Contact
  fatherName?: string | null;
  motherName?: string | null;
  mobileNumber?: string | null;
  alternatePhone?: string | null;
  communicationDistrict?: string | null;
  communicationPinCode?: string | null;
  permanentState?: string | null;
  permanentDistrict?: string | null;
  permanentPinCode?: string | null;
  maritalStatus?: string | null;
  domicileCertificateAvailable?: boolean;
  domicileIssueYear?: number | null;
  // Section 2: Reservation & Quotas
  subCategory?: string | null;
  isEws?: boolean;
  ewsCertificateValidYear?: number | null;
  obcNonCreamyLayer?: boolean;
  casteCertificateState?: string | null;
  casteCertificateIssueYear?: number | null;
  minorityStatus?: string | null;
  pwbdType?: string | null;
  pwbdPercentage?: number | null;
  pwbdScribeRequired?: boolean;
  isExServiceman?: boolean;
  isCentralGovtEmployee?: boolean;
  isStateGovtEmployee?: boolean;
  govtEmployeeYears?: number | null;
  isWidowDivorcedWoman?: boolean;
  isSportsQuota?: boolean;
  sportsQuotaLevel?: string | null;
  // Section 4 summary
  typingEnglishWpm?: number | null;
  typingHindiWpm?: number | null;
  shorthandSpeedWpm?: number | null;
  hasCccCertificate?: boolean;
  qualifiedExams?: string[];
  // Section 5 summary
  totalExperienceMonths?: number;
  // Section 9: Preferences
  preferredPosts?: string[];
  preferredDepartments?: string[];
  targetExamYear?: number | null;
  minPayLevel?: number | null;
  willingToRelocate?: boolean;
  // Section 10: Document Readiness
  documentReadiness?: Record<string, DocumentReadinessStatus> | null;
  // Normalized child records
  educations?: UserEducationRecord[];
  qualifications?: UserQualificationRecord[];
  workExperiences?: UserWorkExperienceRecord[];
  languageSkills?: UserLanguageSkillRecord[];
  physicalProfile?: UserPhysicalProfileRecord | null;
  defenceProfile?: UserDefenceProfileRecord | null;
  // Contextual attributes (legacy compatibility)
  heightCm?: number | null;
  experienceYears?: number | null;
  categoryCertificateDate?: string;
}

export interface UserApplication {
  id: string;
  recruitmentId: string;
  status: ApplicationStatus; // Student-reported application status
  officialEventStatus?: MonitoringEventType | null; // Official recruitment-level event status (kept separate)
  lastConfirmationAt?: string | null; // Last student confirmation timestamp
  pendingConfirmationEventId?: string | null; // Pending confirmation state
  applicationNumber: string;
  registrationNumber: string;
  applicationDate: string;
  feePaid: number;
  notes: string;
  attachedDocIds: string[];
  updatedAt: string;
}

export type DocumentCategory =
  | "Photograph"
  | "Signature"
  | "10th Certificate"
  | "12th Certificate"
  | "Graduation Certificate"
  | "Category Certificate"
  | "Domicile"
  | "Other Documents";

export interface UserDocumentMetadata {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  fileSizeKb: number;
  expiryDate?: string;
  uploadedAt: string;
  previewUrl?: string; // Temporary object URL only, never persisted to localStorage
}

export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: "DEADLINE" | "RESULT" | "ADMIT_CARD" | "SYSTEM" | "OFFICIAL_EVENT";
  read: boolean;
  dismissed?: boolean;
  eventId?: string;
  recruitmentId?: string;
  createdAt: string;
  href?: string;
}

export interface RuleEvaluationItem {
  ruleName: string;
  userValue: string;
  requiredCondition: string;
  status: EligibilityOutcome;
  reason: string;
  sourceReference: string;
}

export interface MissingProfileFieldHint {
  field: string;
  label: string;
  section: string;
  stepId: string;
  href: string;
}

export interface EligibilityEvaluationResult {
  recruitmentId: string;
  recruitmentTitle: string;
  ruleVersion: string;
  overallStatus: EligibilityOutcome;
  classification?: EligibilityClassification;
  verificationStatus?: VerificationStatus;
  unverifiedRuleWarning?: boolean;
  computedAgeOnRefDate: number | null;
  effectiveMaxAge: number;
  items: RuleEvaluationItem[];
  missingFields?: MissingProfileFieldHint[];
}

export interface AppSettings {
  compactCards: boolean;
  reducedMotion: boolean;
  showDemoBanner: boolean;
  deadlineReminderDays: number;
  demoAdminMode: boolean;
  pushNotificationsFutureEnabled?: boolean;
}

// --- Method A Official Recruitment Monitoring & Student Confirmation Engine ---

export type MonitoringEventType =
  | "APPLICATION_OPENED"
  | "APPLICATION_CLOSING_SOON"
  | "APPLICATION_CLOSED"
  | "APPLICATION_STATUS_RELEASED"
  | "EXAM_CITY_RELEASED"
  | "ADMIT_CARD_RELEASED"
  | "EXAM_DATE_ANNOUNCED"
  | "EXAM_RESCHEDULED"
  | "EXAM_COMPLETED"
  | "ANSWER_KEY_RELEASED"
  | "RESULT_DECLARED"
  | "DOCUMENT_VERIFICATION_ANNOUNCED";

export type MonitoringSourceKind =
  | "OFFICIAL_WEBSITE"
  | "OFFICIAL_NOTIFICATION"
  | "RSS_FEED"
  | "PUBLIC_API";

export type MonitoringFrequency = "15m" | "1h" | "6h" | "24h";

export interface MonitoredOfficialSource {
  id: string;
  organizationId: string;
  recruitmentId: string;
  label: string;
  url: string;
  sourceKind: MonitoringSourceKind;
  frequency: MonitoringFrequency;
  enabled: boolean;
  lastCheckedAt: string | null;
  lastCheckStatus: "OK" | "FAILED" | "NEVER_CHECKED";
  lastHttpStatus?: number | null;
  lastError?: string | null;
}

export interface OfficialRecruitmentEvent {
  id: string;
  recruitmentId: string;
  organizationId: string;
  sourceId: string;
  officialSourceUrl: string;
  sourceOrganization: string;
  detectionTimestamp: string;
  publicationTimestamp: string | null;
  eventType: MonitoringEventType;
  title: string;
  summary: string;
  verificationStatus: VerificationStatus;
  eventFingerprint: string;
}

export interface SourceCheckLog {
  id: string;
  sourceId: string;
  sourceUrl: string;
  checkedAt: string;
  status: "OK" | "FAILED";
  httpStatus?: number | null;
  detectedEventsCount: number;
  errorMessage?: string | null;
}

export interface ConfirmationOption {
  label: string;
  value: string;
  suggestedApplicationStatus?: ApplicationStatus;
}

export interface StudentConfirmationPrompt {
  id: string;
  userId: string;
  recruitmentId: string;
  eventId: string;
  eventType: MonitoringEventType;
  question: string;
  options: ConfirmationOption[];
  status: "PENDING" | "ANSWERED" | "DISMISSED";
  createdAt: string;
}

export interface StudentConfirmationResponse {
  id: string;
  userId: string;
  recruitmentId: string;
  eventId: string;
  response: string;
  mappedApplicationStatus?: ApplicationStatus;
  responseTimestamp: string;
}

// --- Post Intelligence, Watchlist, Reminders & Post Preference Manager ---

export type CutoffClassification =
  | "PRELIMS"
  | "MAINS"
  | "SECTIONAL"
  | "FINAL"
  | "POST_ALLOCATION";

export interface PostSalary {
  payLevel: string;
  basicPay: number;
  allowances: string;
  deductions: string;
  grossSalaryEstimate: number;
  inHandSalaryEstimate: number;
  isEstimate: boolean;
  source: string;
  verificationStatus: VerificationStatus;
}

export interface PostVacancy {
  ur: number | null;
  obc: number | null;
  ews: number | null;
  sc: number | null;
  st: number | null;
  pwbd: number | null;
  total: number | null;
  source: string;
  verificationStatus: VerificationStatus;
}

export interface PostEligibilityRule {
  version: string;
  minAge: number;
  maxAge: number;
  ageReferenceDate: string;
  qualification: string;
  requiredEducation: EducationLevel;
  physicalStandards?: string;
  postSpecificNotes: string[];
  source: string;
  verificationStatus: VerificationStatus;
}

export interface PostCutoff {
  id: string;
  recruitmentId: string;
  postId: string | null; // null = examination-level qualifying cutoff
  year: number;
  stage: string;
  classification: CutoffClassification;
  category: SocialCategory;
  cutoffValue: number | null; // Never fabricate missing data as 0
  maxMarks: number;
  methodology: string;
  officialSource: string;
  verificationStatus: VerificationStatus;
}

export interface RecruitmentPost {
  id: string;
  slug: string;
  recruitmentId: string;
  postName: string;
  department: string;
  ministry: string;
  postingLocations: string;
  responsibilities: string;
  promotionHierarchy: string[];
  salary: PostSalary;
  vacancy: PostVacancy;
  eligibility: PostEligibilityRule;
}

export interface UserWatchlistItem {
  id: string;
  userId: string;
  recruitmentId: string;
  addedAt: string;
}

export interface UserReminder {
  id: string;
  userId: string;
  recruitmentId: string;
  title: string;
  reminderDate: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export interface UserPostPreference {
  id: string;
  userId: string;
  recruitmentId: string;
  rankedPostIds: string[];
  status: "DRAFT" | "OFFICIALLY_SUBMITTED";
  confirmedAt?: string | null;
  updatedAt: string;
}

export interface TrackingTimelineEntry {
  id: string;
  recruitmentId: string;
  applicationId: string;
  title: string;
  detail: string;
  kind: "USER_ACTION" | "OFFICIAL_EVENT" | "CONFIRMATION";
  timestamp: string;
}

// --- Advanced Multi-Level Eligibility Engine (Exam -> Recruitment -> Post) ---

export type MultiLevelOutcome =
  | "ELIGIBLE"
  | "INELIGIBLE"
  | "NEEDS_INFORMATION"
  | "CONDITIONAL";

export type EligibilityLevelScope = "EXAMINATION" | "RECRUITMENT" | "POST";

export type RuleConditionNode =
  | {
      type: "AND";
      label?: string;
      children: RuleConditionNode[];
    }
  | {
      type: "OR";
      label?: string;
      children: RuleConditionNode[];
    }
  | {
      type: "AGE_RANGE";
      label: string;
      minAge: number;
      maxAge: number;
      ageReferenceDate: string;
      applyCategoryRelaxation: boolean;
      relaxationObc?: number;
      relaxationScSt?: number;
      relaxationPwbd?: number;
      clause: string;
    }
  | {
      type: "EDUCATION_AT_LEAST";
      label: string;
      requiredEducation: EducationLevel;
      clause: string;
    }
  | {
      type: "DATE_BEFORE_OR_ON";
      label: string;
      field: "qualificationCompletionDate" | "categoryCertificateDate";
      deadlineDate: string;
      clause: string;
    }
  | {
      type: "NUMERIC_MIN";
      label: string;
      field: "heightCm" | "experienceYears";
      minValue: number;
      unit: string;
      genderOverrides?: Partial<Record<"Male" | "Female" | "Other", number>>;
      clause: string;
    }
  | {
      type: "EQUALS";
      label: string;
      field: "nationality" | "domicileState" | "gender";
      expected: string;
      clause: string;
    }
  | {
      type: "CONDITIONAL_CLARIFICATION";
      label: string;
      requiredValue: string;
      reason: string;
      clause: string;
    };

export interface NotificationRuleMetadata {
  recruitmentId: string;
  notificationTitle: string;
  version: string;
  sourceUrl: string;
  clause: string;
  verificationStatus: VerificationStatus;
  effectiveDate: string;
  corrigendumNote?: string;
}

export interface MultiLevelRuleSpec {
  metadata: NotificationRuleMetadata;
  previousVersions?: NotificationRuleMetadata[];
  examConditions: RuleConditionNode[];
  recruitmentConditions: RuleConditionNode[];
  postConditionOverrides: Record<string, RuleConditionNode[]>;
}

export interface ExplainedRuleCheck {
  level: EligibilityLevelScope;
  ruleName: string;
  candidateValue: string;
  requiredValue: string;
  outcome: MultiLevelOutcome;
  relaxationApplied: string;
  reason: string;
  notificationRef: string;
  clause: string;
  ruleVersion: string;
}

export interface PostEligibilityEvaluation {
  postId: string;
  postName: string;
  outcome: MultiLevelOutcome;
  ageCriteriaSummary: string;
  educationSummary: string;
  additionalConditions: string[];
  missingFields: string[];
  applicableRelaxation: string;
  checks: ExplainedRuleCheck[];
}

export interface MultiLevelEligibilityReport {
  recruitmentId: string;
  recruitmentTitle: string;
  ruleVersion: string;
  notificationRef: string;
  examOutcome: MultiLevelOutcome;
  recruitmentOutcome: MultiLevelOutcome;
  examAndRecruitmentChecks: ExplainedRuleCheck[];
  postEvaluations: PostEligibilityEvaluation[];
  contextualFieldsNeeded: Array<"gender" | "heightCm" | "experienceYears">;
}
