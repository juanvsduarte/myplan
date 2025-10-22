export type PermissionOption = {
  id?: number;
  type?: string;
  [key: string]: unknown;
};

export type PermissionNode = {
  id?: number;
  name?: string;
  displayName?: string;
  type?: string;
  options?: PermissionOption[];
  children?: PermissionNode[];
  [key: string]: unknown;
};

export type PermissionsCookie = {
  permissions?: PermissionNode[];
};

export type Site = {
  id?: number | string;
  guid?: string;
  [key: string]: unknown;
};

export type UserData = {
  guid?: string;
  employee_id?: string;
  first_name?: string;
  last_name?: string;
  job_role?: string;
  photo?: string;
  email?: string;
  ability?: unknown;
  sites?: Site[];
  [key: string]: unknown;
};

export type UserInfoCookie = {
  accessToken?: string;
  temporaryToken?: string;
  language?: string;
  userData?: UserData;
  currentSite?: Site | null;
  [key: string]: unknown;
};

export type LoggedAccountInfo = {
  guid?: string;
  employee_id?: string;
  first_name?: string;
  last_name?: string;
  job_role?: string;
  photo?: string;
};

export type PermissionsResponse = {
  data?: {
    permissions?: PermissionNode[];
    sites?: Site[];
  };
};

export type EnvironmentLinks = {
  mySfcLink: string;
  myIndLink: string;
  myIndApiLink: string;
};
