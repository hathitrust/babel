import PageMenuStory from './PageMenuStory.svelte';
import ManifestDecorator from '../../decorators/ManifestDecorator.svelte';

export default {
  title: 'Components/PageMenu',
  component: PageMenuStory,
  decorators: [() => ({ Component: ManifestDecorator })],
};

export const Default = {};
