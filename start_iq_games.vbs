' Start IQ Games for Kids server on http://localhost:3001
' - Dynamically resolves the current script directory as the absolute path
' - Kills any existing process listening on port 3001 before starting
' - Starts node server.js in the background and opens the browser

Option Explicit

Dim fso, shell, baseDir, psKillCmd, startCmd
Dim port

port = 3001

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

' Always resolve absolute path from the directory containing this .vbs file
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)

If Not fso.FileExists(fso.BuildPath(baseDir, "server.js")) Then
    MsgBox "Could not find server.js in:" & vbCrLf & baseDir, vbCritical, "IQ Games Launcher"
    WScript.Quit 1
End If

' Check if port 3001 is already in use; if so, kill the process(es) listening on it
psKillCmd = "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command " & _
    """$conns = Get-NetTCPConnection -LocalPort " & port & " -State Listen -ErrorAction SilentlyContinue; " & _
    "if ($conns) { " & _
    "  $conns | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { " & _
    "    Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue " & _
    "  }; " & _
    "  Start-Sleep -Milliseconds 400 " & _
    "}"""

shell.Run psKillCmd, 0, True

' Set working directory to the repo's absolute path and start the Node server hidden
shell.CurrentDirectory = baseDir
startCmd = "cmd /c cd /d """ & baseDir & """ && node server.js"
shell.Run startCmd, 0, False

' Give the server a moment to bind to port 3001, then open the Game Hub
WScript.Sleep 900
shell.Run "http://localhost:" & port, 1, False

Set shell = Nothing
Set fso = Nothing
