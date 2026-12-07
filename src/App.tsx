import { useEffect, useState } from 'react';
import { activateServiceWorkerUpdate, onServiceWorkerUpdateReady } from './swUpdate';
import { useHashRoute } from './lib/useHashRoute';
import { useAppData } from './lib/useAppData';
import { Header } from './components/Header';
import { TabBar } from './components/TabBar';
import { FollowUpToast } from './components/FollowUpToast';
import { Dashboard } from './screens/Dashboard';
import { Reminders } from './screens/Reminders';
import { Calendar } from './screens/Calendar';
import { YearlyTaskForm, YearlyTasks } from './screens/YearlyTasks';
import { Plants } from './screens/Plants';
import { Notes } from './screens/Notes';

export default function App() {
  const [path, go] = useHashRoute();
  const data = useAppData();
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => onServiceWorkerUpdateReady(() => setUpdateReady(true)), []);

  let screen;
  if (path === '/reminders') screen = <Reminders data={data} />;
  else if (path === '/calendar') screen = <Calendar data={data} go={go} />;
  else if (path === '/calendar/yearly') screen = <YearlyTasks data={data} go={go} />;
  else if (path.startsWith('/calendar/yearly/')) {
    const id = path.slice('/calendar/yearly/'.length);
    screen = <YearlyTaskForm key={id} data={data} taskId={id} go={go} />;
  } else if (path === '/plants') screen = <Plants data={data} />;
  else if (path === '/notes') screen = <Notes />;
  else screen = <Dashboard data={data} />;

  return (
    <div className="app">
      {updateReady ? (
        <div className="update-banner" role="status">
          <span>A new version is ready.</span>
          <button type="button" className="btn outline" onClick={() => void activateServiceWorkerUpdate()}>Update now</button>
        </div>
      ) : null}
      <Header today={data.today} />
      <main className="screen">{screen}</main>
      {data.toast ? (
        <FollowUpToast
          toast={data.toast}
          onUndo={() => data.undoDone(data.toast!.key)}
          onChange={() => {
            const id = data.toast!.taskId;
            data.setToast(null);
            go(`/calendar/yearly/${id}`);
          }}
        />
      ) : null}
      <TabBar active={path} onNavigate={go} />
      <p className="version">Version {__APP_VERSION__}</p>
    </div>
  );
}
