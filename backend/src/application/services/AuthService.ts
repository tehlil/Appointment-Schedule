import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { User } from "@prisma/client";
import { IUserRepository } from "../repositories/IUserRepository";
import { LoginInput, RegisterInput } from "../../interface/validators/AuthValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  private userRepo: IUserRepository;
  private accessSecret: string;
  private refreshSecret: string;
  private accessExpiry: string;
  private refreshExpiry: string;

  constructor(userRepo: IUserRepository) {
    this.userRepo = userRepo;
    this.accessSecret = process.env.JWT_ACCESS_SECRET || "dev_access_token_secret_12345";
    this.refreshSecret = process.env.JWT_REFRESH_SECRET || "dev_refresh_token_secret_67890";
    this.accessExpiry = process.env.JWT_ACCESS_EXPIRY || "15m";
    this.refreshExpiry = process.env.JWT_REFRESH_EXPIRY || "7d";
  }

  /**
   * Register a new user.
   */
  public async register(input: RegisterInput): Promise<Omit<User, "passwordHash">> {
    const existing = await this.userRepo.findByEmail(input.email);
    if (existing) {
      throw new Error("Email already registered");
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    
    const user = await this.userRepo.create({
      ...input,
      passwordHash
    });

    AppLogger.info(`User registered successfully: ${user.email}`, { userId: user.id, role: user.role });

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Log in user, returning Access and Refresh Tokens.
   */
  public async login(input: LoginInput): Promise<AuthTokens & { user: Omit<User, "passwordHash"> }> {
    const user = await this.userRepo.findByEmail(input.email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error("Invalid credentials");
    }

    const tokens = await this.generateTokenPair(user);
    
    const { passwordHash: _, ...userWithoutPassword } = user;
    
    AppLogger.info(`User logged in successfully: ${user.email}`, { userId: user.id });

    return {
      ...tokens,
      user: userWithoutPassword
    };
  }

  /**
   * Refresh the access and refresh tokens.
   */
  public async refresh(token: string): Promise<AuthTokens> {
    const storedToken = await this.userRepo.findRefreshToken(token);
    if (!storedToken) {
      throw new Error("Invalid refresh token");
    }

    // Verify expiry in DB
    if (storedToken.expiresAt.getTime() < Date.now()) {
      await this.userRepo.deleteRefreshToken(token);
      throw new Error("Refresh token expired");
    }

    // Verify JWT signature
    try {
      jwt.verify(token, this.refreshSecret);
    } catch (err) {
      await this.userRepo.deleteRefreshToken(token);
      throw new Error("Invalid refresh token signature");
    }

    // Retrieve user
    const user = await this.userRepo.findById(storedToken.userId);
    if (!user) {
      throw new Error("User associated with token not found");
    }

    // Delete old refresh token (Token rotation)
    await this.userRepo.deleteRefreshToken(token);

    // Generate new pair
    const tokens = await this.generateTokenPair(user);

    AppLogger.info(`Refreshed auth token pair for user: ${user.email}`, { userId: user.id });
    return tokens;
  }

  /**
   * Log out user by destroying current refresh token.
   */
  public async logout(token: string): Promise<void> {
    await this.userRepo.deleteRefreshToken(token);
    AppLogger.info("Logged out user by revoking refresh token");
  }

  /**
   * Helper to generate and save JWT token pairs.
   */
  private async generateTokenPair(user: User): Promise<AuthTokens> {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      hospitalId: user.hospitalId
    };

    const accessToken = jwt.sign(payload, this.accessSecret, {
      expiresIn: this.accessExpiry as any
    });

    const refreshToken = jwt.sign({ sub: user.id, jti: uuidv4() }, this.refreshSecret, {
      expiresIn: this.refreshExpiry as any
    });

    // Calculate expiry (default 7 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Matches default 7d

    await this.userRepo.saveRefreshToken(user.id, refreshToken, expiresAt);

    return {
      accessToken,
      refreshToken
    };
  }
}
