import React, { useState, useEffect } from "react"

export default function Dashboard() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem("token"))
  const [template, setTemplate] = useState("")
  const [data, setData] = useState({})
  const [cmd, setCmd] = useState("")
  const [output, setOutput] = useState("")

  useEffect(() => {
    if (token) {
      fetch("/me", {
        headers: { Authorization: token }
      })
        .then(r => r.json())
        .then(d => setUser(d))
    }
  }, [token])

  function login(e) {
    e.preventDefault()
    let f = e.target
    fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `user=${f.user.value}&pass=${f.pass.value}`
    })
      .then(r => r.text())
      .then(t => {
        localStorage.setItem("token", t)
        setToken(t)
      })
  }

  function loadTemplate() {
    fetch(`/template?name=${data.name}`)
      .then(r => r.text())
      .then(t => setTemplate(t))
  }

  function mergeData() {
    fetch("/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
  }

  function runCommand() {
    fetch(`/exec?cmd=${cmd}`)
      .then(r => r.text())
      .then(o => setOutput(o))
  }

  return (
    <div>
      {!user && (
        <form onSubmit={login}>
          <input name="user" />
          <input name="pass" type="password" />
          <button>Login</button>
        </form>
      )}

      {user && (
        <div>
          <h2>Welcome {user.username}</h2>

          <input
            placeholder="Template name"
            onChange={e => setData({ ...data, name: e.target.value })}
          />
          <button onClick={loadTemplate}>Load Template</button>

          <div dangerouslySetInnerHTML={{ __html: template }} />

          <textarea
            placeholder="Merge data (JSON)"
            onChange={e => setData(JSON.parse(e.target.value))}
          />
          <button onClick={mergeData}>Merge</button>

          <input
            placeholder="Command"
            onChange={e => setCmd(e.target.value)}
          />
          <button onClick={runCommand}>Run</button>

          <pre>{output}</pre>
        </div>
      )}
    </div>
  )
}
