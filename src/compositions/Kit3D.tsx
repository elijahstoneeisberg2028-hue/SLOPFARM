/** Gallery compositions for the 3D kit (Remotion ids: Kit3D-Characters, Kit3D-Money, Kit3D-Buildings, Kit3D-Markets). */
import React from 'react';
import {KitGallery} from '../components/three/kit/gallery';
import {GALLERY_CHARACTERS} from '../components/three/kit/Characters3D';
import {GALLERY_MONEY} from '../components/three/kit/Money3D';
import {GALLERY_BUILDINGS} from '../components/three/kit/Buildings3D';
import {GALLERY_MARKETS} from '../components/three/kit/Markets3D';

export const KitCharacters: React.FC = () => <KitGallery title="Characters" items={GALLERY_CHARACTERS} cell={2.4} />;
export const KitMoney: React.FC = () => <KitGallery title="Money" items={GALLERY_MONEY} cell={2.0} />;
export const KitBuildings: React.FC = () => <KitGallery title="Buildings" items={GALLERY_BUILDINGS} cell={3.2} columns={2} />;
export const KitMarkets: React.FC = () => <KitGallery title="Markets" items={GALLERY_MARKETS} cell={2.6} columns={2} />;
