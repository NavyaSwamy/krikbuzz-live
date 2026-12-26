declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; role: "FAN" | "ADMIN"; username: string };
    }
  }
}

export {};
