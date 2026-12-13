import { z } from 'zod'

export const DomainEnum = z.enum([
  'DEV', 'BUSINESS', 'CREATIVE', 'HEALTH', 'TRAVEL', 'LEARNING', 'LIFE',
])
export const IdeaStatusEnum = z.enum(['PENDING', 'ENRICHED', 'ACTIVE', 'PARKED', 'ARCHIVED'])

// The AI service only reads the first 3000 characters, so cap there.
export const CreateIdeaSchema = z.object({
  title: z.string().trim().min(1).max(200),
  rawDump: z.string().trim().min(1).max(3000),
  domain: DomainEnum,
})

export const UpdateIdeaSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  status: IdeaStatusEnum.optional(),
})

export const ListIdeasQuery = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  domain: DomainEnum.optional(),
})

export const SearchSchema = z.object({
  query: z.string().trim().min(1).max(500),
})

export const CheckinSchema = z.object({
  availableHours: z.number().int().min(1).max(80),
  energyLevel: z.number().int().min(1).max(5),
  domainLeaning: DomainEnum.optional(),
})