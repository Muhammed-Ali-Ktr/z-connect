; v1 no longer installs this DLL. During an upgrade, check the legacy path
; before copying anything and let the user resolve a lock without killing ADB.
!macro NSIS_HOOK_PREINSTALL
  IfFileExists "$INSTDIR\engine\AdbWinApi.dll" 0 zconnect_legacy_engine_done
  Push $0
  System::Call 'kernel32::CreateFileW(w "$INSTDIR\engine\AdbWinApi.dll", i 0x40000000, i 0, p 0, i 3, i 0, p 0) p.r0'
  StrCmp $0 "-1" zconnect_legacy_engine_busy
  System::Call 'kernel32::CloseHandle(p r0)'
  Pop $0
  Goto zconnect_legacy_engine_done
zconnect_legacy_engine_busy:
  Pop $0
  MessageBox MB_OK|MB_ICONSTOP "The previous Z-Connect engine is in use or cannot be accessed. Close Z-Connect and the ADB process from this installation, then run setup again. Other ADB processes can stay open." /SD IDOK
  Abort
zconnect_legacy_engine_done:
!macroend
