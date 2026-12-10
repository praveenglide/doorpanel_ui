const path = require('path');
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
    mode: 'production',
    //target: 'electron31.0-main',
    //entry: "./index.js",
    entry: "./app/index.js",
    devtool: false,   // no source maps in production — reduces bundle.js size
    output: {
      path: path.join(__dirname, 'app/dist/'),
      //publicPath: path.join(__dirname, 'app/dist/'),
      //publicPath: '../dist/',
      filename: 'bundle.js'
    },
    resolve: {
        modules: [
            "node_modules",
            path.resolve(__dirname, "app")
        ],
        extensions: [".js", ".json", ".jsx", ".css"]
    },
    context: __dirname,
    //context: path.join(__dirname, 'app/'),
    module: {
        rules: [
            {
                test: /\.js$/,
                exclude: /node_modules/,
                use: 'babel-loader'
            },
            {
                test: /\.(css|scss|sass)$/,
                use: [
                    MiniCssExtractPlugin.loader, // This replaces ExtractTextPlugin.extract()
                    {
                        loader: "css-loader",
                        options: {
                            modules: true,
                            sourceMap: false,
                            esModule: false,
                            modules: {
                                localIdentName: '[name]__[local]___[hash:base64:5]',
                                exportLocalsConvention: 'as-is'
                            }
                        }
                    },
                    {
                        loader: 'sass-loader',
                        options: {
                            sourceMap: true,
                        }
                    }
                ]
            },
            {
                test: /\.(jpeg|jpg|png|gif)$/,
                type: 'asset/resource',
                /*
                use: [{
                    loader: 'file-loader',
                    options: {
                        name: '[name].[ext]',
                        //limit: 8192,
                    }
                }]
                */
            },
            {
                test: /\.(ttf|eot|otf|svg|woff|woff2)$/,
                type: 'asset/resource',
                /*
                use: [{
                    loader: 'file-loader',
                    options: {
                        esModule: false,
                    }
                }]
                */
            },
            {
                test: /\.html$/,
                use: 'html-loader'
            },
            /*
            {
                test: /\.json$/,
                use: 'json-loader'
            },
            */
            /*
            {
                test: /\.html$/,
                loader: 'html-loader'
            }
            */
        ]
    },
    plugins: [
        new HtmlWebpackPlugin({
            //template: 'app.html',
            template: './app/app.html',
        }),
        new MiniCssExtractPlugin({ // Add this plugin to handle CSS extraction
            filename: "styles.css"
        }),
        new webpack.DefinePlugin({
            //'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
            'process.env.DEBUG': JSON.stringify(process.env.DEBUG),
        })
    ]
};