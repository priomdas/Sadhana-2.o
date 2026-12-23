// Reserved contracts only. No Android permissions are requested by these interfaces.
export interface FutureNativeServices {
 usage?: {
  hasAccess():Promise<boolean>
  openUsageSettings():Promise<void>
  collectAggregates(day:string, zone:string, excluded:string[]):Promise<{screenMinutes:number,apps:Record<string,number>}>
  syncIfEnabled(account:string,day:string):Promise<void>
 }
 notifications?: {
  requestPermission():Promise<boolean>
  schedule(id:string, time:string, route:string):Promise<void>
  configurePush(enabled:boolean, allowedRoutes:string[]):Promise<void>
 }
 updates?: {
  installed():Promise<{packageId:string,versionCode:number}>
  metadata():Promise<{versionCode:number,digest:string,url:string}>
  downloadAndVerify():Promise<void>
  launchVerifiedInstaller():Promise<void>
 }
 experience?: {
  haptic():void
  onResume(callback:()=>void):()=>void
  shareFile(file:File):Promise<void>
 }
}
