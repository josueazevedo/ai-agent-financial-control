export class ApplicationNotFoundError extends Error {
  constructor(message = "Record not found") {
    super(message);
    this.name = "ApplicationNotFoundError";
  }
}

export class ApplicationConflictError extends Error {
  constructor(message = "The record conflicts with existing data") {
    super(message);
    this.name = "ApplicationConflictError";
  }
}
