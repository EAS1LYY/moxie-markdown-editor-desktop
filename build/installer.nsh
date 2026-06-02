; ============================================================
; 墨写 - NSIS Custom Include
; ============================================================

; --- Post-install: shortcuts + registry ---
!macro customInstall
  CreateDirectory "$SMPROGRAMS\墨写"
  CreateShortCut "$SMPROGRAMS\墨写\墨写.lnk" "$INSTDIR\墨写.exe"
  CreateShortCut "$DESKTOP\墨写.lnk" "$INSTDIR\墨写.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "DisplayName" "墨写"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "UninstallString" '"$INSTDIR\Uninstall 墨写.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "DisplayIcon" '"$INSTDIR\墨写.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "Publisher" "墨写"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "DisplayVersion" "1.0.0"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写" "NoRepair" 1
!macroend

!macro customUnInstall
  Delete "$SMPROGRAMS\墨写\墨写.lnk"
  RMDir "$SMPROGRAMS\墨写"
  Delete "$DESKTOP\墨写.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\墨写"
!macroend
