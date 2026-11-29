import { Empty, Btn } from '../components/ui.jsx';

export default function NotFound() {
  return <Empty icon="alert" title="Page not found" text="This screen doesn't exist." action={<Btn to="/">Go to dashboard</Btn>} />;
}
