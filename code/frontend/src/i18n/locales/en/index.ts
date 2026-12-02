import type { TranslationSchema } from '../../types';
import { common } from './common';
import { nav } from './nav';
import { auth } from './auth';
import { dashboard } from './dashboard';
import { projects } from './projects';
import { tasks } from './tasks';
import { users } from './users';
import { extensions } from './extensions';
import { roadmap } from './roadmap';
import { reports } from './reports';
import { notifications } from './notifications';
import { activity } from './activity';
import { profile } from './profile';
import { evaluation } from './evaluation';

export const en: TranslationSchema = {
  common,
  nav,
  auth,
  dashboard,
  projects,
  tasks,
  users,
  extensions,
  roadmap,
  reports,
  notifications,
  activity,
  profile,
  evaluation,
};
