import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useUserStore } from '../user'
import * as authApi from '@/api/auth'

// Mock the auth API
vi.mock('@/api/auth', () => ({
  getProfile: vi.fn(),
  refreshToken: vi.fn()
}))

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('should initialize with empty token', () => {
    const store = useUserStore()
    expect(store.accessToken).toBeNull()
    expect(store.userInfo).toBeNull()
  })

  it('should be authenticated if token is present', () => {
    const store = useUserStore()
    store.accessToken = 'test-token'
    expect(store.isAuthenticated).toBe(true)
  })

  it('should clear state on logout', () => {
    const store = useUserStore()
    store.accessToken = 'test-token'
    store.userInfo = { id: 1, nickname: 'Test' } as any
    
    store.logout()
    
    expect(store.accessToken).toBeNull()
    expect(store.userInfo).toBeNull()
  })

  describe('initializeAuth', () => {
    it('should restore token via refresh call', async () => {
      const store = useUserStore()
      const mockToken = 'new-access-token'
      
      // Setup state for refresh logic (userInfo must exist but token missing)
      store.userInfo = { id: 1 } as any
      store.accessToken = null
      
      // Mock successful refresh
      vi.mocked(authApi.refreshToken).mockResolvedValue({
        code: 200,
        data: { accessToken: mockToken, expiresAt: Date.now() + 3600 }
      } as any)

      await store.initializeAuth()

      expect(store.accessToken).toBe(mockToken)
      expect(authApi.refreshToken).toHaveBeenCalled()
    })

    it('should reset state on refresh failure', async () => {
      const store = useUserStore()
      store.userInfo = { id: 1 } as any
      store.accessToken = null
      
      // Mock failed refresh
      vi.mocked(authApi.refreshToken).mockRejectedValue(new Error('Unauthorized'))

      await store.initializeAuth()

      expect(store.accessToken).toBeNull()
      expect(store.userInfo).toBeNull()
    })
  })
})
