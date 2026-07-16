export interface SecurityPolicy {
  enforce: boolean
  allowRemember: boolean
  interval: number
  stepupActions: string[]
  ipAllowList: string
  ipDenyList: string
  sessionTimeout: number
  sessionIdleTimeout: number
}

export interface FactorsConfig {
  factors: string[]
}

export const DEFAULT_POLICY: SecurityPolicy = {
  enforce: false,
  allowRemember: false,
  interval: 15,
  stepupActions: [],
  ipAllowList: "",
  ipDenyList: "",
  sessionTimeout: 120,
  sessionIdleTimeout: 60,
}

export const DEFAULT_FACTORS: FactorsConfig = { factors: [] }
