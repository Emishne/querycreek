import { BaseService } from './base';

/**
 * Authentication service handling user authentication operations
 */
export class AuthService extends BaseService {
  /**
   * Sign up a new user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} username - User username
   * @returns {Promise<{user: Object, session: Object}>}
   */
  async signUp(email, password, username) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Validate inputs
      this.validateRequired({ email, password, username }, ['email', 'password', 'username']);
      this.validateEmail(email);

      const trimmedEmail = this.sanitizeString(email);
      const trimmedUsername = this.sanitizeString(username);

      // Check username availability
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('username', trimmedUsername)
        .single();

      if (existingUser) {
        throw new Error('Username already taken');
      }

      // Create auth user
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { username: trimmedUsername }
        }
      });

      if (error) throw error;

      return { user: data.user, session: data.session };
    } catch (error) {
      this.handleError(error, 'AuthService.signUp');
    }
  }

  /**
   * Sign in an existing user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<{user: Object, session: Object}>}
   */
  async signIn(email, password) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ email, password }, ['email', 'password']);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: this.sanitizeString(email),
        password
      });

      if (error) throw error;

      return { user: data.user, session: data.session };
    } catch (error) {
      this.handleError(error, 'AuthService.signIn');
    }
  }

  /**
   * Sign out the current user
   * @returns {Promise<void>}
   */
  async signOut() {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'AuthService.signOut');
    }
  }

  /**
   * Get current session
   * @returns {Promise<Object|null>}
   */
  async getSession() {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    } catch (error) {
      this.handleError(error, 'AuthService.getSession');
    }
  }

  /**
   * Get current user
   * @returns {Promise<Object|null>}
   */
  async getCurrentUser() {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase.auth.getUser();
      
      // If auth session is missing, return null instead of throwing
      // This is expected behavior when user is not logged in
      if (error) {
        if (error.message?.includes('Auth session missing') || 
            error.message?.includes('session_not_found') ||
            error.name === 'AuthSessionMissingError' ||
            error.__isAuthError) {
          return null;
        }
        throw error;
      }
      
      return data.user;
    } catch (error) {
      this.handleError(error, 'AuthService.getCurrentUser');
    }
  }

  /**
   * Send password reset email
   * @param {string} email - User email
   * @returns {Promise<void>}
   */
  async resetPassword(email) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ email }, ['email']);
      this.validateEmail(email);

      const { error } = await supabase.auth.resetPasswordForEmail(
        this.sanitizeString(email),
        {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`
        }
      );
      
      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'AuthService.resetPassword');
    }
  }

  /**
   * Update user password
   * @param {string} newPassword - New password
   * @returns {Promise<void>}
   */
  async updatePassword(newPassword) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ newPassword }, ['newPassword']);

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'AuthService.updatePassword');
    }
  }

  /**
   * Verify user session and return user if authenticated
   * @returns {Promise<Object|null>} User object or null
   */
  async verifyAuth() {
    try {
      const session = await this.getSession();
      if (!session) return null;

      const user = await this.getCurrentUser();
      return user;
    } catch (error) {
      this.logger.warn('Auth verification failed:', error);
      return null;
    }
  }
}

export const authService = new AuthService();
