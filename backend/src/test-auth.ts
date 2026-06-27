import { AuthService } from "./application/services/AuthService";
import { IUserRepository } from "./application/repositories/IUserRepository";
import { User, RefreshToken, Role } from "@prisma/client";
import { RegisterInput } from "./interface/validators/AuthValidator";

// 1. Create a mock implementation of IUserRepository
class MockUserRepository implements IUserRepository {
  private users: User[] = [];
  private refreshTokens: RefreshToken[] = [];

  public async findByEmail(email: string): Promise<User | null> {
    const user = this.users.find(u => u.email === email);
    return user || null;
  }

  public async findById(id: string): Promise<User | null> {
    const user = this.users.find(u => u.id === id);
    return user || null;
  }

  public async create(data: RegisterInput & { passwordHash: string }): Promise<User> {
    const user: User = {
      id: `user-uuid-${this.users.length + 1}`,
      email: data.email,
      passwordHash: data.passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      isEmailVerified: true,
      hospitalId: data.hospitalId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    };
    this.users.push(user);
    return user;
  }

  public async saveRefreshToken(userId: string, token: string, expiresAt: Date): Promise<RefreshToken> {
    const rToken: RefreshToken = {
      id: `token-uuid-${this.refreshTokens.length + 1}`,
      userId,
      token,
      expiresAt,
      createdAt: new Date()
    };
    this.refreshTokens.push(rToken);
    return rToken;
  }

  public async findRefreshToken(token: string): Promise<RefreshToken | null> {
    console.log("DB: findRefreshToken. Total tokens:", this.refreshTokens.length);
    const rToken = this.refreshTokens.find(t => t.token === token);
    console.log("DB: token found in DB:", !!rToken);
    return rToken || null;
  }

  public async deleteRefreshToken(token: string): Promise<void> {
    console.log("DB: deleteRefreshToken. Before count:", this.refreshTokens.length);
    this.refreshTokens = this.refreshTokens.filter(t => t.token !== token);
    console.log("DB: deleteRefreshToken. After count:", this.refreshTokens.length);
  }

  public async deleteUserRefreshTokens(userId: string): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter(t => t.userId !== userId);
  }
}

async function runTests() {
  console.log("=========================================");
  console.log("Running Authentication & RBAC Unit Tests...");
  console.log("=========================================");

  const mockRepo = new MockUserRepository();
  const authService = new AuthService(mockRepo);

  // Test 1: User Registration
  console.log("Test 1: Registering new patient user...");
  const registerInput: RegisterInput = {
    email: "test.patient@gmail.com",
    password: "Password123!",
    firstName: "Alice",
    lastName: "Smith",
    role: Role.PATIENT,
    hospitalId: "hospital-uuid-123"
  };

  const registeredUser = await authService.register(registerInput);
  if (registeredUser.email === registerInput.email && registeredUser.role === Role.PATIENT) {
    console.log("✅ Registration test passed.");
  } else {
    throw new Error("❌ Registration test failed.");
  }

  // Test 2: Double Registration Prevention
  console.log("Test 2: Verifying double registration prevention...");
  try {
    await authService.register(registerInput);
    throw new Error("❌ Double registration test failed (allowed same email twice).");
  } catch (error: any) {
    if (error.message === "Email already registered") {
      console.log("✅ Double registration blocked correctly.");
    } else {
      throw error;
    }
  }

  // Test 3: User Login
  console.log("Test 3: Logging in registered user...");
  const loginResult = await authService.login({
    email: "test.patient@gmail.com",
    password: "Password123!"
  });

  if (loginResult.accessToken && loginResult.refreshToken && loginResult.user.email === "test.patient@gmail.com") {
    console.log("✅ Login test passed. Tokens generated.");
  } else {
    throw new Error("❌ Login test failed.");
  }

  // Test 4: Token Rotation on Refresh
  console.log("Test 4: Refreshing token (Token Rotation)...");
  const initialRefreshToken = loginResult.refreshToken;
  
  // Wait a millisecond to differentiate times
  await new Promise(resolve => setTimeout(resolve, 10));

  const refreshResult = await authService.refresh(initialRefreshToken);
  if (refreshResult.accessToken && refreshResult.refreshToken) {
    console.log("✅ Refresh test passed. New tokens generated.");
  } else {
    throw new Error("❌ Refresh test failed.");
  }

  // Test 5: Verify Old Refresh Token is invalidated
  console.log("Test 5: Verifying rotated token is invalidated...");
  try {
    await authService.refresh(initialRefreshToken);
    throw new Error("❌ Token reuse test failed (reused rotated token).");
  } catch (error: any) {
    if (error.message === "Invalid refresh token") {
      console.log("✅ Rotated token reuse blocked correctly.");
    } else {
      throw error;
    }
  }

  console.log("=========================================");
  console.log("🎉 All Authentication Unit Tests Passed successfully!");
  console.log("=========================================");
}

runTests().catch(err => {
  console.error("Test runner encountered error:", err);
  process.exit(1);
});
