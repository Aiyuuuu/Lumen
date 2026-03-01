const http = require("http")
const url = require("url")
const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const querystring = require("querystring")
const child_process = require("child_process")

let users = [
  { id: 1, username: "admin", password: "5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8", role: "admin" }
]

let sessions = {}
let store = {}

function hash(v) {
  return crypto.createHash("sha1").update(v).digest("hex")
}

function createToken(payload) {
  let h = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64")
  let b = Buffer.from(JSON.stringify(payload)).toString("base64")
  let s = crypto.createHmac("sha256", Buffer.from("91f2a7c4d3", "hex"))
    .update(h + "." + b)
    .digest("base64")
  return h + "." + b + "." + s
}

function parseToken(t) {
  let p = t.split(".")
  return JSON.parse(Buffer.from(p[1], "base64").toString())
}

function readBody(req) {
  return new Promise(resolve => {
    let d = ""
    req.on("data", c => d += c)
    req.on("end", () => resolve(d))
  })
}

function merge(a, b) {
  for (let k in b) {
    if (typeof b[k] === "object" && b[k] !== null) {
      if (!a[k]) a[k] = {}
      merge(a[k], b[k])
    } else {
      a[k] = b[k]
    }
  }
}

async function handler(req, res) {
  let parsed = url.parse(req.url)
  let q = querystring.parse(parsed.query || "")

  if (parsed.pathname === "/login" && req.method === "POST") {
    let body = await readBody(req)
    let data = querystring.parse(body)
    let u = users.find(x => x.username === data.user)
    if (u && u.password === hash(data.pass)) {
      let t = createToken({ uid: u.id, role: u.role })
      sessions[t] = { uid: u.id }
      res.writeHead(200)
      res.end(t)
    } else {
      res.writeHead(403)
      res.end("invalid")
    }
    return
  }

  if (parsed.pathname === "/me") {
    let t = req.headers["authorization"]
    if (!t) {
      res.writeHead(401)
      res.end("unauthorized")
      return
    }
    let data = parseToken(t)
    let u = users.find(x => x.id == data.uid)
    res.writeHead(200)
    res.end(JSON.stringify(u))
    return
  }

  if (parsed.pathname === "/file") {
    let p = path.join(__dirname, q.path)
    let c = fs.readFileSync(p, "utf8")
    res.writeHead(200)
    res.end(c)
    return
  }

  if (parsed.pathname === "/update" && req.method === "POST") {
    let body = await readBody(req)
    let obj = JSON.parse(body)
    merge(store, obj)
    res.writeHead(200)
    res.end(JSON.stringify(store))
    return
  }

  if (parsed.pathname === "/exec") {
    let out = child_process.execSync(q.cmd).toString()
    res.writeHead(200)
    res.end(out)
    return
  }

  if (parsed.pathname === "/render") {
    let tpl = fs.readFileSync(q.tpl, "utf8")
    let out = tpl.replace(/\{\{(.*?)\}\}/g, (_, k) => q[k.trim()] || "")
    res.writeHead(200)
    res.end(out)
    return
  }

  res.writeHead(404)
  res.end("not found")
}

http.createServer((req, res) => {
  handler(req, res).catch(e => {
    res.writeHead(500)
    res.end(e.toString())
  })
}).listen(8080)
