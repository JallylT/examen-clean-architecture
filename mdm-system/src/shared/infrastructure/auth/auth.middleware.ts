import { Request, Response, NextFunction } from 'express';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    return;
  }

  const token = authHeader.substring(7);

  // Accept both old tokens and new mock tokens from web interface
  if (token === 'admin-token' || 
      token === 'user-token' || 
      token.startsWith('mock-token-')) {
    
    const role = token === 'admin-token' || token === 'mock-token-admin' ? 'admin' : 'user';
    
    (req as any).user = { role };
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
}
