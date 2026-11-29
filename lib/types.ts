export interface Event {
  id: string
  slug: string
  title: string
  type: "Birdwatch" | "Cleanup" | "Talk" | "Workshop" | "Campaign" | "Global event"
  date: string
  time: string
  location: string
  shortDescription: string
  fullDescription: string
  spotsTotal: number
  spotsLeft: number
  registrationUrl?: string
  coverImage: string
  tags: string[]
  featured: boolean
  requiresRvuEmail?: boolean
  isPublished?: boolean
  isPast?: boolean
  externalFormUrl?: string | null
}

export interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  author: string
  authorRole: string
  date: string
  coverImage: string
  tags: string[]
  readingTimeMinutes: number
}

export interface Member {
  id: string
  name: string
  role: string
  department: string
  year: string | null
  bio: string
  avatar: string
  interests: string[]
  instagram: string | null
  email: string | null
}

export interface TeamData {
  students: Member[]
  faculty: Member[]
}

export interface TeamMemberProfile {
  id: string
  name: string
  role: string
  department: string
  year: string | null
  bio: string
  avatar: string
  imageUrl?: string | null
  imagePublicId?: string | null
  focusAreas: string[]
  socials: TeamSocialLink[]
  isFounder?: boolean
}

export interface TeamSocialLink {
  platform: "linkedin" | "x" | "instagram" | "email" | "website" | "other"
  url: string
}

export interface TeamCommittee {
  id: string
  name: string
  description: string
  focus: string
  imageUrl?: string | null
  imagePublicId?: string | null
  leads: string[]
  openRoles: string[]
}

export interface TeamHierarchyData {
  studentAdvisors: TeamMemberProfile[]
  leadershipCore: TeamMemberProfile[]
  committees: TeamCommittee[]
  facultyMentors: TeamMemberProfile[]
}

export interface BiodiversityGroup {
  name: string
  count: number
  icon: string
  highlight: string
  color: string
}

export interface BiodiversityObservation {
  species: string
  commonName: string
  date: string
  observer: string
  imageUrl: string | null
}

export interface BiodiversityData {
  lastUpdated: string
  totalSpecies: number
  iNaturalistProjectUrl: string
  groups: BiodiversityGroup[]
  recentObservations: BiodiversityObservation[]
}

export type INatQualityGrade = "research" | "needs_id" | "casual"

export type INatTaxonAncestor = {
  id: number
  name: string
  rank: string
}

export type INatTaxon = {
  id: number
  name: string
  preferred_common_name?: string
  iconic_taxon_name?: string
  rank: string
  default_photo?: {
    square_url?: string
    medium_url?: string
    url?: string
  } | null
  conservation_status?: {
    status_name?: string
    authority?: string
  } | null
  conservation_statuses?: Array<{
    status_name?: string
    authority?: string
  }>
  ancestors?: INatTaxonAncestor[]
}

export type INatUser = {
  id: number
  login: string
  name?: string | null
  icon_url?: string | null
}

export type INatObservationPhoto = {
  id: number
  url: string
  attribution?: string | null
}

export type INatObservation = {
  id: number
  uuid: string
  species_guess?: string | null
  observed_on?: string | null
  observed_on_string?: string | null
  time_observed_at?: string | null
  observed_time_zone?: string | null
  quality_grade: INatQualityGrade
  taxon?: INatTaxon | null
  user?: INatUser | null
  photos?: INatObservationPhoto[]
  place_guess?: string | null
  location?: string | null
  positional_accuracy?: number | null
  captive?: boolean
  comments_count?: number
  identifications_count?: number
  annotations?: Array<{
    id?: number
    controlled_attribute?: {
      label?: string
      name?: string
    }
    controlled_value?: {
      label?: string
      name?: string
    }
  }>
  description?: string | null
  uri?: string | null
  tag_list?: string[]
  tags?: string[]
}

export type INatObserver = {
  user: INatUser
  observation_count: number
  species_count: number
}

export type INatGroupCount = {
  name: string
  count: number
}

export type INatMonthlyCount = {
  date: string
  count: number
}

export type INatStats = {
  totalObservations: number
  totalSpecies: number
  totalObservers: number
  groupCounts: INatGroupCount[]
  topObservers: INatObserver[]
  monthlyObservations: INatMonthlyCount[]
}

export type EBirdObservation = {
  speciesCode: string
  comName: string
  sciName: string
  obsDt: string
  howMany?: number
  subId: string
  userDisplayName: string
  lat: number
  lng: number
  locId?: string
  locName?: string
  obsValid?: boolean
  obsReviewed?: boolean
}

export type EBirdSpecies = {
  speciesCode: string
  comName: string
  sciName: string
  category?: string
  familyCode?: string
  familyComName?: string
  familySciName?: string
  order?: string
}

export type EBirdHotspot = {
  locId: string
  name: string
  latitude: number
  longitude: number
  countryCode: string
  subnational1Code: string
  subnational2Code?: string
  latestObsDt?: string
  numSpeciesAllTime: number
}

export interface NavItem {
  label: string
  href: string
  external?: boolean
}

export interface ActivityItem {
  id: string
  title: string
  description: string
  iconType: "bird" | "cleanup" | "talk" | "biodiversity" | "campaign" | "globe"
  colorScheme: "forest" | "amber" | "teal"
  href: string
}

export interface StatItem {
  value: number
  suffix: string
  label: string
}

export interface Partner {
  name: string
  shortName: string
  url: string
  logoSrc: string
  logoAlt: string
  tagline?: string
  featured?: boolean
}

export interface ParentOrganisation {
  name: string
  shortName: string
  url: string
  logoSrc: string
  logoAlt: string
  description: string
}

export interface CommunityPlatform {
  name: string
  shortName: string
  url: string
  logoSrc: string
  logoAlt: string
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}
