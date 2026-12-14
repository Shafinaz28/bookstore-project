// validate(schema) checks req.body; validate(schema, "query") checks the query string
// and puts the parsed values on req.valid (Express 5's req.query is read-only).
const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    return res.status(400).json({ message: result.error.issues[0].message });
  }
  if (source === "body") req.body = result.data;
  else req.valid = result.data;
  next();
};

module.exports = validate;
