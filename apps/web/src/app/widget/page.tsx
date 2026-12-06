import type { Metadata } from 'next';

import { Widget } from '../../components/widget';

export const metadata: Metadata = {
  title: 'Siberia Pets Widget',
  robots: { index: false, follow: false }
};
const Page = () => <Widget />;

export default Page;
