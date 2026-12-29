' Start IQ Games for Kids server in the background on http://localhost:3001
' - Dynamically resolves the current script directory as the absolute path
' - Kills any existing process listening on port 3001 before starting
' - Starts node src\server.js silently in the background (no console, no browser popup)

Option Explicit

Dim fso, shell, baseDir, psKillCmd, startCmd
Dim port

port = 3001

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

' Always resolve absolute path from the directory containing this .vbs file
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)

If Not fso.FileExists(fso.BuildPath(baseDir, "src\server.js")) Then
    MsgBox "Could not find src\server.js in:" & vbCrLf & baseDir, vbCritical, "IQ Games Launcher"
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

' Set working directory to the repo's absolute path and start the Node server hidden in the background
shell.CurrentDirectory = baseDir
startCmd = "cmd /c cd /d """ & baseDir & """ && node src\server.js"
shell.Run startCmd, 0, False

' Verify whether port 3001 is actually listening (retry up to ~3 seconds)
Dim psCheckCmd, isRunning, attempt
isRunning = False
psCheckCmd = "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command " & _
    """if (Get-NetTCPConnection -LocalPort " & port & " -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"""

For attempt = 1 To 6
    WScript.Sleep 500
    If shell.Run(psCheckCmd, 0, True) = 0 Then
        isRunning = True
        Exit For
    End If
Next

If isRunning Then
    MsgBox "IQ Games server started successfully in the background!" & vbCrLf & vbCrLf & _
           "URL: http://localhost:" & port & vbCrLf & _
           "Folder: " & baseDir, vbInformation, "IQ Games Launcher"
Else
    MsgBox "Failed to start IQ Games server on port " & port & "." & vbCrLf & _
           "Please check that Node.js is installed and try again.", vbCritical, "IQ Games Launcher"
End If

Set shell = Nothing
Set fso = Nothing
