// Production settings are the default, so forgetting to set NODE_ENV can never weaken security.
process.env.NODE_ENV = "development";
await import("./index");
export {};
