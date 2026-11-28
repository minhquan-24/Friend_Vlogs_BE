export const InjectModel = () => () => {};
export const getModelToken = (model: any) => (typeof model === 'string' ? model : model.name || 'Model');
export class SequelizeModule {
  static forFeature() {
    return { module: SequelizeModule };
  }
}
