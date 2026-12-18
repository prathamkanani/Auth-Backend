// [#] LEARNING:
// Express provides a Request interface.
//
// TypeScript allows us to extend certain existing interfaces through a mechanism called declaration merging.
//
// We're telling TypeScript:
// Whenever you encounter an Express Request, it may also contain a user property with an id.
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
            }
        }
    }
}

export { }