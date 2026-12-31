import { middleware } from './middleware.ts'

export interface RequestIdOptions {
  /** The header the id is read from and written to. Default: `x-request-id`. */
  header?: string
}

/** Visible ASCII only, so an incoming id cannot write its own lines into your logs. */
const ID = /^[\x21-\x7e]{1,128}$/
const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/

/**
 * Put it in the app's `use`. Keeps a usable incoming id, makes a new one
 * otherwise, and puts it on every reply, errors and 404s included.
 * The handler reads it as `c.requestId`.
 */
export function requestId(options: RequestIdOptions = {}) {
  const header = (options.header ?? 'x-request-id').toLowerCase()
  if (!HEADER_NAME.test(header)) {
    throw new Error(`requestId: "${options.header}" is not a header name`)
  }
  return middleware((c) => {
    const incoming = c.header(header)
    const id = incoming && ID.test(incoming) ? incoming : crypto.randomUUID()
    c.set(header, id)
    // A handler may answer with its own Response, which does not carry c.set headers.
    c.after(({ headers }) => {
      headers[header] = id
    })
    return { requestId: id }
  })
}
