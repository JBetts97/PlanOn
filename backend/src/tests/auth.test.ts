import request from "supertest";
import app from "../index";

describe("Auth API", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({ email: "test@example.com", password: "password123" });

      expect(response.statusCode).toBe(201);
      expect(response.body.token).toBeDefined();
    });

    it("should reject existing email", async () => {
      await request(app)
        .post("/api/auth/register")
        .send({ email: "test@example.com", password: "password123" });

      const response = await request(app)
        .post("/api/auth/register")
        .send({ email: "test@example.com", password: "password123" });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("POST /api/auth/login", () => {
    it("should login with valid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@example.com", password: "password123" });

      expect(response.statusCode).toBe(200);
      expect(response.body.token).toBeDefined();
    });

    it("should reject bad credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "wrong@example.com", password: "wrongpassword" });

      expect(response.body.error).toBe("Invalid credentials");
    });
  });
});
