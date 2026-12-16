import { Response } from 'express'

interface Meta {
  page?:     number
  pageSize?: number
  total?:    number
}

export function sendOk(res: Response, data: unknown, meta?: Meta) {
  return res.status(200).json({ success: true, data, ...(meta ? { meta } : {}) })
}

export function sendCreated(res: Response, data: unknown) {
  return res.status(201).json({ success: true, data })
}

export function sendNoContent(res: Response) {
  return res.status(204).send()
}
